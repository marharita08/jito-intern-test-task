function convertHtml2JsonAndSet() {
  const htmlTextAreaValue = document.getElementById("html").value;
  const jsonArea = document.getElementById("json");
  jsonArea.textContent = "Converting…";

  html2json(htmlTextAreaValue, (jsonObj) => {
    jsonArea.textContent = JSON.stringify(jsonObj, null, 2);
  });
}

/**
 * Converts an HTML string into a JSON object representation.
 * Processing is split into chunks via requestAnimationFrame so the browser
 * UI thread stays responsive even for very large inputs.
 *
 * @param {string}   htmlText
 * @param {function} onDone     called with the result object when parsing completes
 * @param {number}   chunkSize  number of tokens processed per animation frame (default 500)
 *
 * Result object on success:
 * {
 *   nodes:    Node[],     // the parsed tree (always present, even when warnings exist)
 *   warnings: Warning[]  // structural issues found; empty array means clean input
 * }
 *
 * Result object on hard error (non-string input):
 * {
 *   error:   string,
 *   message: string
 * }
 *
 * Node shapes:
 *   { type: "element",  tag, attrs?, children? }
 *   { type: "text",     content }
 *   { type: "comment",  content }
 *   { type: "doctype",  content }
 *   { type: "cdata",    content }
 *   { type: "style",    content }   <- raw CSS text, not re-parsed
 *   { type: "script",   content }   <- raw JS  text, not re-parsed
 *
 * Warning shapes:
 *   { code: "UNCLOSED_TAG",    tag,      position }
 *   { code: "STRAY_CLOSE_TAG", tag,      position }
 *   { code: "UNCLOSED_ATTR",   raw,      position }
 *   { code: "MALFORMED_TAG",   raw,      position }
 */
function html2json(htmlText, onDone, chunkSize = 500) {
  if (typeof htmlText !== "string") {
    onDone({ error: "INPUT_TYPE_ERROR", message: `Expected a string but received ${typeof htmlText}.` });
    return;
  }

  const trimmed = htmlText.trim();
  if (trimmed === "") {
    onDone({ nodes: [], warnings: [] });
    return;
  }

  // Tokenisation runs synchronously — it must scan the string sequentially
  // and cannot be meaningfully split across frames.
  let tokens, tokenWarnings;
  try {
    ({ tokens, tokenWarnings } = tokenise(trimmed));
  } catch (err) {
    onDone({ error: "PARSE_ERROR", message: String(err) });
    return;
  }

  // Tree building is chunked: each frame processes up to chunkSize tokens,
  // then yields so the browser can handle repaints and user input.
  const root = [];
  const stack = [{ children: root }];
  const treeWarnings = [];
  let offset = 0;

  function processChunk() {
    const end = Math.min(offset + chunkSize, tokens.length);
    for (let i = offset; i < end; i++) {
      applyToken(tokens[i], stack, treeWarnings);
    }
    offset = end;

    if (offset < tokens.length) {
      requestAnimationFrame(processChunk);
    } else {
      // Finalise: tags still open on the stack never received a closing tag.
      for (let i = stack.length - 1; i > 0; i--) {
        treeWarnings.push({
          code: "UNCLOSED_TAG",
          tag: stack[i].tag,
          position: stack[i]._tokenPos,
        });
      }
      const nodes = clean(root);
      onDone({ nodes, warnings: [...tokenWarnings, ...treeWarnings] });
    }
  }

  requestAnimationFrame(processChunk);
}

// ════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════════════════════════

/**
 * Tags whose inner content must be read as raw text, not re-tokenised.
 * Anything inside these tags is stored verbatim and not scanned for child tags.
 */
const RAW_CONTENT_TAGS = new Set(["style", "script", "textarea", "title"]);

/**
 * Standard HTML5 void elements — self-closing by nature, never have children.
 * Author-written "/>" is also respected for any other tag.
 */
const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

// ════════════════════════════════════════════════════════════════════════════
// TOKENISER
// ════════════════════════════════════════════════════════════════════════════

/**
 * Walks the HTML string with a cursor and produces a flat token array.
 *
 * Token shapes (all include pos: number = byte offset in original string):
 *   { type:"doctype",  raw, content, pos }
 *   { type:"comment",  raw, content, pos }
 *   { type:"cdata",    raw, content, pos }
 *   { type:"rawtext",  raw, tag, content, pos }   <- style / script / etc.
 *   { type:"open",     raw, tag, attrs, selfClosing, pos }
 *   { type:"close",    raw, tag, pos }
 *   { type:"text",     raw, content, pos }
 */
function tokenise(html) {
  const tokens = [];
  const warnings = [];
  let pos = 0;

  while (pos < html.length) {

    // ── raw-content mode ────────────────────────────────────────────────────
    // If the most-recently emitted token was an open tag for a raw-content
    // element, consume everything up to the matching close tag as raw text.
    const lastToken = tokens[tokens.length - 1];
    if (lastToken && lastToken.type === "open" && RAW_CONTENT_TAGS.has(lastToken.tag)) {
      const tag = lastToken.tag;
      const closeRe = new RegExp(`</${tag}\\s*>`, "i");
      const match = closeRe.exec(html.slice(pos));

      if (match) {
        const rawContent = html.slice(pos, pos + match.index);
        tokens.push({ type: "rawtext", raw: rawContent, tag, content: rawContent, pos });
        pos += match.index;
        // The closing tag itself will be picked up in the next iteration
      } else {
        // No closing tag — capture rest of input, emit warning
        const rawContent = html.slice(pos);
        tokens.push({ type: "rawtext", raw: rawContent, tag, content: rawContent, pos });
        warnings.push({ code: "UNCLOSED_TAG", tag, position: lastToken.pos });
        pos = html.length;
      }
      continue;
    }

    // ── normal mode ─────────────────────────────────────────────────────────

    if (html[pos] !== "<") {
      // Collect plain text up to the next "<"
      const next = html.indexOf("<", pos);
      const raw = next === -1 ? html.slice(pos) : html.slice(pos, next);
      tokens.push({ type: "text", raw, content: raw, pos });
      pos += raw.length;
      continue;
    }

    // -- HTML comment: <!-- ... -->
    if (html.startsWith("<!--", pos)) {
      const end = html.indexOf("-->", pos + 4);
      if (end === -1) {
        const raw = html.slice(pos);
        warnings.push({ code: "MALFORMED_TAG", raw: raw.slice(0, 40), position: pos });
        tokens.push({ type: "comment", raw, content: raw.slice(4), pos });
        pos = html.length;
      } else {
        const raw = html.slice(pos, end + 3);
        tokens.push({ type: "comment", raw, content: raw.slice(4, -3), pos });
        pos = end + 3;
      }
      continue;
    }

    // -- CDATA: <![CDATA[ ... ]]>
    if (html.startsWith("<![CDATA[", pos)) {
      const end = html.indexOf("]]>", pos + 9);
      if (end === -1) {
        const raw = html.slice(pos);
        tokens.push({ type: "cdata", raw, content: raw.slice(9), pos });
        pos = html.length;
      } else {
        const raw = html.slice(pos, end + 3);
        tokens.push({ type: "cdata", raw, content: raw.slice(9, -3), pos });
        pos = end + 3;
      }
      continue;
    }

    // -- DOCTYPE: <!DOCTYPE ...>
    if (/^<!DOCTYPE/i.test(html.slice(pos, pos + 9))) {
      const end = html.indexOf(">", pos);
      if (end === -1) {
        warnings.push({ code: "MALFORMED_TAG", raw: html.slice(pos, pos + 40), position: pos });
        pos = html.length;
      } else {
        const raw = html.slice(pos, end + 1);
        tokens.push({ type: "doctype", raw, content: raw.slice(2, -1).trim(), pos });
        pos = end + 1;
      }
      continue;
    }

    // -- Closing tag: </tag>
    if (html.startsWith("</", pos)) {
      const end = html.indexOf(">", pos + 2);
      if (end === -1) {
        warnings.push({ code: "MALFORMED_TAG", raw: html.slice(pos, pos + 40), position: pos });
        pos = html.length;
      } else {
        const raw = html.slice(pos, end + 1);
        const tag = raw.slice(2, -1).trim().toLowerCase();
        tokens.push({ type: "close", raw, tag, pos });
        pos = end + 1;
      }
      continue;
    }

    // -- Opening / void / self-closing tag: <tag ...>  or  <tag ... />
    if (/^<[a-zA-Z]/.test(html.slice(pos, pos + 2))) {
      const nameMatch = html.slice(pos).match(/^<([a-zA-Z][a-zA-Z0-9.-]*)/);
      const nameEnd = pos + nameMatch[0].length; // cursor after "<tagName"

      const { tagEnd, unclosedQuote, malformed } = findTagEnd(html, nameEnd);

      if (malformed) {
        // The tag boundary is ambiguous — emit warning and treat the
        // current "<" as literal text so we don't swallow subsequent tags.
        warnings.push({
          code: unclosedQuote ? "UNCLOSED_ATTR" : "MALFORMED_TAG",
          raw: html.slice(pos, Math.min(tagEnd, pos + 80)),
          position: pos,
        });
        tokens.push({ type: "text", raw: "<", content: "<", pos });
        pos++;
        continue;
      }

      const raw = html.slice(pos, tagEnd + 1);
      const tag = parseTagName(raw);
      const attrs = parseAttrs(raw);
      const selfClosing = raw.endsWith("/>") || VOID_TAGS.has(tag);

      tokens.push({ type: "open", raw, tag, attrs, selfClosing, pos });
      pos = tagEnd + 1;
      continue;
    }

    // -- Stray "<" that doesn't start any known construct
    tokens.push({ type: "text", raw: "<", content: "<", pos });
    pos++;
  }

  return { tokens, tokenWarnings: warnings };
}

/**
 * Starting from `start` (the index just after "<tagName"), scan forward to
 * find the index of the ">" that closes this tag.
 *
 * Rules that flag a tag as malformed and stop scanning early:
 *   - A quoted attribute value that contains a newline character
 *     (real attribute values virtually never span lines; a newline inside
 *     a quote almost always means the author forgot to close it).
 *   - A bare "<" encountered outside of a quoted value
 *     (means a new tag has started before the current one was closed).
 *
 * Returns { tagEnd, unclosedQuote, malformed }:
 *   tagEnd       — index of the ">" (or the position where scanning stopped)
 *   unclosedQuote — the quote character that was open when scanning stopped, or null
 *   malformed    — true when the tag boundary could not be determined cleanly
 */
function findTagEnd(html, start) {
  let i = start;
  let inQuote = null;

  while (i < html.length) {
    const ch = html[i];

    if (inQuote) {
      if (ch === inQuote) {
        inQuote = null; // attribute value closed normally
      } else if (ch === "\n") {
        // Quote spans a newline → almost certainly a forgotten closing quote.
        // Stop here so we don't swallow the next line's tags as attr content.
        return { tagEnd: i, unclosedQuote: inQuote, malformed: true };
      }
    } else {
      if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === ">") {
        return { tagEnd: i, unclosedQuote: null, malformed: false };
      } else if (ch === "<") {
        // A new tag started — the current tag was never closed.
        return { tagEnd: i, unclosedQuote: null, malformed: true };
      }
    }
    i++;
  }

  // Reached end of string without finding ">"
  return { tagEnd: i, unclosedQuote: inQuote, malformed: true };
}

/** Extract the lowercase tag name from a raw open-tag string. */
function parseTagName(raw) {
  const m = raw.match(/^<([a-zA-Z][a-zA-Z0-9.-]*)/);
  return m ? m[1].toLowerCase() : "";
}

/**
 * Extract attributes from a raw open-tag string.
 * Handles: key="val", key='val', key=val, and boolean key.
 */
function parseAttrs(raw) {
  const attrs = {};
  // Remove "<tagName" prefix and trailing ">" or "/>"
  const body = raw.replace(/^<[a-zA-Z][a-zA-Z0-9.-]*/i, "").replace(/\/?>$/, "");

  const ATTR_RE = /([\w:.-]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'`=]+)))?/g;
  let m;
  while ((m = ATTR_RE.exec(body)) !== null) {
    const name = m[1];
    const value =
      m[2] !== undefined ? m[2] :
      m[3] !== undefined ? m[3] :
      m[4] !== undefined ? m[4] :
      true; // boolean attribute
    attrs[name] = value;
  }
  return attrs;
}

// ════════════════════════════════════════════════════════════════════════════
// TREE BUILDER
// ════════════════════════════════════════════════════════════════════════════

/**
 * Converts the flat token list into a nested node tree.
 * Returns { nodes: Node[], treeWarnings: Warning[] }.
 */
function buildTree(tokens) {
  const root = [];
  const stack = [{ children: root }]; // synthetic root frame
  const warnings = [];

  for (let i = 0; i < tokens.length; i++) {
    applyToken(tokens[i], stack, warnings);
  }

  // Anything remaining on the stack above the synthetic root is unclosed
  for (let i = stack.length - 1; i > 0; i--) {
    warnings.push({
      code: "UNCLOSED_TAG",
      tag: stack[i].tag,
      position: stack[i]._tokenPos,
    });
  }

  return { nodes: root, treeWarnings: warnings };
}

/**
 * Applies a single token to the mutable stack + warnings.
 * Extracted here so that html2jsonAsync can reuse the same logic.
 */
function applyToken(token, stack, warnings) {
  const parent = stack[stack.length - 1];

  switch (token.type) {
    case "text":
      parent.children.push({ type: "text", content: token.content });
      break;

    case "comment":
      parent.children.push({ type: "comment", content: token.content.trim() });
      break;

    case "cdata":
      parent.children.push({ type: "cdata", content: token.content });
      break;

    case "doctype":
      parent.children.push({ type: "doctype", content: token.content });
      break;

    case "rawtext": {
      // Map the originating tag to a node type; everything else is "text"
      const nodeType =
        token.tag === "style"  ? "style"  :
        token.tag === "script" ? "script" :
        "text";
      parent.children.push({ type: nodeType, content: token.content });
      break;
    }

    case "open": {
      const node = {
        type: "element",
        tag: token.tag,
        ...(Object.keys(token.attrs).length > 0 && { attrs: token.attrs }),
        children: [],
        _tokenPos: token.pos, // bookkeeping — stripped by clean()
      };
      parent.children.push(node);
      if (!token.selfClosing) {
        stack.push(node);
      }
      break;
    }

    case "close": {
      // Walk up the stack to find the matching open element.
      // This gracefully handles missing intermediate close tags.
      let found = false;
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === token.tag) {
          stack.splice(i); // pop down to (not including) the matched element
          found = true;
          break;
        }
      }
      if (!found) {
        warnings.push({ code: "STRAY_CLOSE_TAG", tag: token.tag, position: token.pos });
      }
      break;
    }
  }
}

// ════════════════════════════════════════════════════════════════════════════
// POST-PROCESSOR
// ════════════════════════════════════════════════════════════════════════════

/**
 * Recursively cleans the raw node array:
 * - drops whitespace-only text nodes
 * - removes empty children arrays
 * - strips internal _tokenPos field
 */
function clean(nodes) {
  const result = [];
  for (const n of nodes) {
    if (n.type === "text" && n.content.trim() === "") continue;

    if (n.type === "element") {
      const { _tokenPos, children, ...rest } = n;
      const cleanedChildren = clean(children);
      const node = { ...rest };
      if (cleanedChildren.length > 0) node.children = cleanedChildren;
      result.push(node);
    } else {
      result.push(n);
    }
  }
  return result;
}

// ── UI helpers ────────────────────────────────────────────────────────────────

// SAMPLE_1 and SAMPLE_2 are injected by the <script type="module"> in index.html.
// They are assigned to window so these non-module functions can reach them.
function showExample1() {
  if (typeof window.SAMPLE_1 === "undefined") {
    document.getElementById("json").textContent = JSON.stringify(
      { error: "SAMPLE_1 not loaded", message: "Make sure html_samples/index.js is present." },
      null, 2
    );
    return;
  }
  document.getElementById("html").value = window.SAMPLE_1;
  convertHtml2JsonAndSet();
}

function showExample2() {
  if (typeof window.SAMPLE_2 === "undefined") {
    document.getElementById("json").textContent = JSON.stringify(
      { error: "SAMPLE_2 not loaded", message: "Make sure html_samples/index.js is present." },
      null, 2
    );
    return;
  }
  document.getElementById("html").value = window.SAMPLE_2;
  convertHtml2JsonAndSet();
}
