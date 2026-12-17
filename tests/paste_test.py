"""Run `pnpm preview` first, then: python tests/paste_test.py"""
from playwright.sync_api import sync_playwright

WEB = """<h2>Title</h2><p>Some <b>bold</b>, <i>italic</i> and <a href="https://example.com/a">a link</a>. Use <code>a_b</code>.</p>
<ul><li>one<ul><li>nested</li></ul></li><li>two</li></ul><ol start="3"><li>three</li><li>four</li></ol>
<pre class="language-js">const a = 1;<br>const b = 2;</pre>
<table><tr><td><p>Name</p></td><td>Qty</td></tr><tr><td>Rice</td><td>2</td></tr></table>
<h1>H one</h1><blockquote><pre>ls \\


  -la</pre></blockquote><p>x<sup>2</sup> “q” — a<br>b</p><ul><li><p>item</p><pre>k = 1</pre></li></ul><img src="data:image/png;base64,AAAA" alt="chart">
<script>window.pwned=1</script><img src="x" onerror="window.pwned=1"><a href="javascript:alert(1)">bad</a>"""
GDOCS = """<b style="font-weight:normal" id="docs-internal-guid-1"><p><span style="font-weight:700">Strong</span><span> and </span><span style="font-style:italic">slanted</span></p></b>"""

WRITE = """async ([html, text]) => {
  const items = {'text/plain': new Blob([text], {type: 'text/plain'})};
  if (html) items['text/html'] = new Blob([html], {type: 'text/html'});
  await navigator.clipboard.write([new ClipboardItem(items)]);
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(permissions=["clipboard-read", "clipboard-write"], viewport={"width": 390, "height": 800})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://localhost:4173")
    for name, html, text in [("web", WEB, "x"), ("gdocs", GDOCS, "x"), ("plain", "", "# already markdown\n- item")]:
        page.evaluate(WRITE, [html, text])
        if name == "web": page.click("#paste-zone")
        page.keyboard.press("Control+V")
        page.wait_for_timeout(200)
        print(f"=== {name}\n{page.input_value('#output')}")
    page.click("#copy")
    print("=== copied:", repr(page.evaluate("navigator.clipboard.readText()")))
    print("script ran:", page.evaluate("window.pwned || false"), "| errors:", errors)
    page.screenshot(path="/tmp/shot.png")
    browser.close()
