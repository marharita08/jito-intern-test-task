window.SAMPLE_1 = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="Comprehensive HTML sample for html2json testing" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Sample 1 — Valid HTML</title>
  <link rel="stylesheet" href="styles.css" />
  <link rel="icon" type="image/png" href="favicon.png" />
  <style>
    body > header { background: #333; color: #fff; }
    .card::before { content: "→"; }
    @media (max-width: 768px) { nav ul { flex-direction: column; } }
    a[href^="https"] { color: green; }
  </style>
</head>
<body>

  <!-- ═══ HEADER & NAV ═══ -->
  <header id="site-header" class="header sticky" data-role="banner">
    <h1>html<span class="highlight">&amp;</span>json</h1>
    <nav aria-label="Main navigation">
      <ul role="list">
        <li><a href="#home" accesskey="h">Home</a></li>
        <li><a href="#media">Media</a></li>
        <li><a href="#forms">Forms</a></li>
        <li><a href="#tables">Tables</a></li>
        <li><a href="https://example.com" target="_blank" rel="noopener noreferrer">External</a></li>
      </ul>
    </nav>
  </header>

  <main id="home">

    <!-- ═══ TEXT & INLINE ELEMENTS ═══ -->
    <section aria-labelledby="text-heading">
      <h2 id="text-heading">Text &amp; Inline Elements</h2>
      <p>
        This paragraph contains <strong>bold</strong>, <em>italic</em>,
        <u>underline</u>, <s>strikethrough</s>, <mark>highlighted</mark>,
        <small>small print</small>, and <code>inline code</code>.
      </p>
      <p>
        Superscript: E = mc<sup>2</sup>.
        Subscript: H<sub>2</sub>O.
        Abbreviation: <abbr title="HyperText Markup Language">HTML</abbr>.
        Quote: <q cite="https://example.com">cited inline quote</q>.
      </p>
      <p>
        Special entities: &lt;tag&gt;, &amp;, &copy; 2024, &mdash;,
        non&#8209;breaking&#8209;hyphen, &#9733; (star).
      </p>
      <blockquote cite="https://example.com">
        <p>A longer block quotation pulled from an external source.</p>
        <footer><cite>— Some Author</cite></footer>
      </blockquote>
      <pre><code>
        function greet(name) {
          if (name &amp;&amp; name.length &gt; 0) {
            return \`Hello, \${name}!\`;
          }
        }
      </code></pre>
    </section>

    <!-- ═══ LISTS ═══ -->
    <section>
      <h2>Lists</h2>
      <ul>
        <li>Unordered item one</li>
        <li>Unordered item two
          <ul>
            <li>Nested item A</li>
            <li>Nested item B</li>
          </ul>
        </li>
        <li>Unordered item three</li>
      </ul>
      <ol type="A" start="3">
        <li>Ordered item C</li>
        <li>Ordered item D</li>
      </ol>
      <dl>
        <dt>html2json</dt>
        <dd>A function that converts HTML markup into a JSON tree.</dd>
        <dt>Token</dt>
        <dd>The smallest meaningful unit produced by the tokeniser.</dd>
      </dl>
    </section>

    <!-- ═══ MEDIA ═══ -->
    <section id="media">
      <h2>Media &amp; Embedded Content</h2>

      <!-- void tags — no children, some with explicit />, some without -->
      <img src="photo.jpg" alt="A scenic mountain view" width="800" height="600" loading="lazy" />
      <img src="avatar.png" alt="User avatar" decoding="async">
      <br>
      <hr />

      <figure>
        <picture>
          <source srcset="hero.webp" type="image/webp" />
          <source srcset="hero.jpg"  type="image/jpeg" />
          <img src="hero.jpg" alt="Hero image fallback" />
        </picture>
        <figcaption>Responsive image with &lt;picture&gt; element</figcaption>
      </figure>

      <figure>
        <video controls width="640" height="360" poster="thumb.jpg" preload="metadata">
          <source src="clip.mp4"  type="video/mp4" />
          <source src="clip.webm" type="video/webm" />
          <track kind="subtitles" src="subs.vtt" srclang="en" label="English" default />
          Your browser does not support the video element.
        </video>
        <figcaption>Video with multiple sources and subtitles</figcaption>
      </figure>

      <audio controls>
        <source src="audio.ogg" type="audio/ogg" />
        <source src="audio.mp3" type="audio/mpeg" />
      </audio>

      <iframe
        src="https://example.com/embed"
        width="560"
        height="315"
        title="Embedded page"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin"
        allowfullscreen>
      </iframe>
    </section>

    <!-- ═══ FORMS ═══ -->
    <section id="forms">
      <h2>Forms</h2>
      <form action="/submit" method="post" enctype="multipart/form-data" novalidate>
        <fieldset>
          <legend>Personal Details</legend>

          <label for="fullname">Full name <span aria-hidden="true">*</span></label>
          <input id="fullname" type="text" name="fullname" placeholder="Jane Doe"
                 required autocomplete="name" minlength="2" maxlength="100" />

          <label for="email">Email</label>
          <input id="email" type="email" name="email" placeholder="jane@example.com"
                 required autocomplete="email" />

          <label for="age">Age</label>
          <input id="age" type="number" name="age" min="0" max="120" step="1" />

          <label for="dob">Date of birth</label>
          <input id="dob" type="date" name="dob" />

          <label for="score">Score (0–100)</label>
          <input id="score" type="range" name="score" min="0" max="100" value="50" />

          <label for="avatar">Profile picture</label>
          <input id="avatar" type="file" name="avatar" accept="image/*" multiple />

          <label for="secret">Password</label>
          <input id="secret" type="password" name="secret" autocomplete="new-password" />

          <input type="hidden" name="csrf_token" value="abc123xyz" />
        </fieldset>

        <fieldset>
          <legend>Preferences</legend>

          <label for="color">Favourite colour</label>
          <input id="color" type="color" name="color" value="#4a90e2" />

          <label for="theme">Theme</label>
          <select id="theme" name="theme" multiple size="3">
            <optgroup label="Light">
              <option value="dawn">Dawn</option>
              <option value="paper" selected>Paper</option>
            </optgroup>
            <optgroup label="Dark">
              <option value="midnight">Midnight</option>
              <option value="void">Void</option>
            </optgroup>
          </select>

          <label for="bio">Bio</label>
          <textarea id="bio" name="bio" rows="4" cols="40"
                    placeholder="Tell us about yourself…" maxlength="500">Default bio text with <entities> &amp; "quotes".</textarea>

          <p>Newsletter:</p>
          <label><input type="radio" name="newsletter" value="daily" /> Daily</label>
          <label><input type="radio" name="newsletter" value="weekly" checked /> Weekly</label>
          <label><input type="radio" name="newsletter" value="never" /> Never</label>

          <label>
            <input type="checkbox" name="agree" value="yes" required />
            I agree to the <a href="/terms">Terms &amp; Conditions</a>
          </label>
        </fieldset>

        <button type="submit" disabled>Submit</button>
        <button type="reset">Reset</button>
        <input type="submit" value="Alternative submit" />
      </form>
    </section>

    <!-- ═══ TABLES ═══ -->
    <section id="tables">
      <h2>Tables</h2>
      <table>
        <caption>Monthly revenue by region</caption>
        <colgroup>
          <col span="1" style="background:#f0f0f0" />
          <col span="3" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" rowspan="2">Region</th>
            <th scope="colgroup" colspan="3">Quarter</th>
          </tr>
          <tr>
            <th scope="col">Q1</th>
            <th scope="col">Q2</th>
            <th scope="col">Q3</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">North</th>
            <td>$1,200</td><td>$1,400</td><td>$1,350</td>
          </tr>
          <tr>
            <th scope="row">South</th>
            <td>$980</td><td>$1,050</td><td>$1,100</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>$2,180</td><td>$2,450</td><td>$2,450</td>
          </tr>
        </tfoot>
      </table>
    </section>

    <!-- ═══ INTERACTIVE & SEMANTIC ═══ -->
    <section>
      <h2>Interactive &amp; Semantic Elements</h2>

      <details open>
        <summary>Click to expand</summary>
        <p>Hidden content revealed on expand.</p>
      </details>

      <dialog id="my-dialog">
        <p>This is a native dialog element.</p>
        <button onclick="document.getElementById('my-dialog').close()">Close</button>
      </dialog>

      <div role="tablist">
        <button role="tab" aria-selected="true"  aria-controls="panel-1" id="tab-1">Tab 1</button>
        <button role="tab" aria-selected="false" aria-controls="panel-2" id="tab-2">Tab 2</button>
      </div>
      <div role="tabpanel" id="panel-1" aria-labelledby="tab-1">Panel 1 content.</div>
      <div role="tabpanel" id="panel-2" aria-labelledby="tab-2" hidden>Panel 2 content.</div>

      <address>
        Contact: <a href="mailto:test@example.com">test@example.com</a><br />
        <a href="tel:+1234567890">+1 (234) 567-890</a>
      </address>

      <time datetime="2024-06-15T09:00:00Z">June 15, 2024</time>
      <data value="42">forty-two</data>
      <meter min="0" max="100" low="25" high="75" optimum="90" value="82">82%</meter>
      <progress max="100" value="65">65%</progress>
    </section>

    <!-- ═══ CUSTOM ELEMENTS & DATA ATTRIBUTES ═══ -->
    <section>
      <h2>Custom Elements &amp; Data Attributes</h2>
      <my-tooltip data-tip="Hover me" data-position="top" aria-describedby="tip-1">
        <span id="tip-1">Custom web component</span>
      </my-tooltip>
      <app-card
        data-id="007"
        data-json='{"key":"value","num":42}'
        data-kebab-case-attr="works"
        tabindex="0">
        Card content
      </app-card>
    </section>

  </main>

  <!-- ═══ FOOTER ═══ -->
  <footer role="contentinfo">
    <p>&copy; 2024 html2json. All rights reserved.</p>
    <nav aria-label="Footer navigation">
      <a href="/privacy">Privacy</a> &middot;
      <a href="/terms">Terms</a>
    </nav>
  </footer>

  <script>
    // Script content with operators that look like tags: x < y && y > z
    const items = document.querySelectorAll('[data-id]');
    items.forEach(el => {
      const val = parseInt(el.dataset.id, 10);
      if (val < 10 && val > 0) {
        el.classList.add('single-digit');
      }
    });

    
  </script>

</body>
</html>`;
