/** Paste2Vault's own clean-up, run on the parsed HTML before conversion. */

export interface CodeBlock {
  readonly token: string;
  readonly code: string;
}

/**
 * Removes unwanted content and swaps each code block's text for a token, so the
 * Markdown clean-up cannot alter the code (trailing `\`, blank lines, quotes).
 */
export function prepare(body: HTMLElement): CodeBlock[] {
  const doc = body.ownerDocument;
  body.querySelectorAll('script, style, noscript, title, button').forEach((el) => el.remove());

  // Embedded base64 images would flood the note with unreadable text.
  body.querySelectorAll('img[src^="data:"]').forEach((img) => {
    img.replaceWith(img.getAttribute('alt') ?? '');
  });

  // Do not carry script links into the user's notes.
  body.querySelectorAll('a[href^="javascript:" i]').forEach((a) => a.replaceWith(...a.childNodes));

  return Array.from(body.querySelectorAll('pre'), (pre, index) => {
    pre.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    const markup = `${pre.parentElement?.className ?? ''} ${pre.outerHTML}`;
    const language = markup.match(/(?:language-|lang-|highlight-source-|highlight highlight-)([\w+#-]+)/)?.[1] ?? '';
    const text = (pre.textContent ?? '').replace(/\n+$/, '');
    const token = `\uF8FE${index}\uF8FF`;
    const code = doc.createElement('code');
    code.dataset.fence = fenceFor(text);
    code.dataset.language = language;
    code.textContent = token;
    pre.replaceChildren(code);
    return { token, code: text };
  });
}

/** A backtick fence longer than any run of backticks inside the code. */
export function fenceFor(code: string): string {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  return '`'.repeat(longest + 1);
}

/** Puts the code back, repeating any quote or list indent on every line. */
export function restoreCode(markdown: string, blocks: readonly CodeBlock[]): string {
  return blocks.reduce(
    (result, { token, code }) =>
      result.replace(new RegExp(`^(.*)${token}`, 'm'), (_match, prefix: string) =>
        code
          .split('\n')
          .map((line) => prefix + line)
          .join('\n'),
      ),
    markdown,
  );
}
