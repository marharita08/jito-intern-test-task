window.SAMPLE_2 = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Sample 2 — Warning Cases</title>
</head>
<body>

  <!-- ─── 1. UNCLOSED_ATTR: quote opened but spans a newline ─── -->
  <section>
    <h2>1. UNCLOSED_ATTR</h2>
    <p>The input below has a placeholder attribute whose quote is never closed
       on the same line — the parser stops at the newline and emits a warning.</p>
    <input type="text" placeholder="type here
           value="oops">
    <p>This paragraph is still parsed correctly after the bad input above.</p>
    <p>The anchor below has an href whose quote is not closed:</p>
    <a href="https://example.com
    <span>Span after bad anchor — recovered and parsed normally.</span>
  </section>

  <!-- ─── 2. MALFORMED_TAG: tag with no closing > ─── -->
  <section>
    <h2>2. MALFORMED_TAG</h2>
    <p>Normal paragraph before the malformed tag.</p>
    <div id="missing-bracket"
    <p>This paragraph follows a tag whose &gt; was never written.
       The parser detects the next &lt; as a boundary and recovers from here.</p>
  </section>

  <!-- ─── 3. STRAY_CLOSE_TAG: closing tags with no matching open ─── -->
  <section>
    <h2>3. STRAY_CLOSE_TAG</h2>
    <p>Paragraph closed normally.</p>
    </article>
    </aside>
    </blockquote>
    <p>Content after three stray closing tags — each generates its own warning.</p>
  </section>

  <!-- ─── 4. UNCLOSED_TAG: tags that reach end-of-input still open ─── -->
  <section>
    <h2>4. UNCLOSED_TAG</h2>
    <p>The div and ul below are intentionally never closed.
       No closing tag or ancestor ever pops them off the stack,
       so they produce UNCLOSED_TAG warnings at end of input.</p>
  </section>

  <div id="unclosed-div">
    <ul id="unclosed-ul">
      <li>Item one</li>
      <li>Item two — ul and div above are never closed</li>`