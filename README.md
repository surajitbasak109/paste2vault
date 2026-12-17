# Paste2Vault

Paste rich clipboard content, get Markdown for Obsidian or any Markdown editor.
Everything runs in the browser. Nothing is uploaded.

## Run locally

    pnpm install
    pnpm dev

## Deploy to Netlify

**Drag and drop:** run `pnpm build`, then drop the `dist` folder on https://app.netlify.com/drop.

**From GitHub:** push this folder to a repository and import it in Netlify.
`netlify.toml` already sets the build command (`pnpm build`) and publish folder (`dist`).

## Limits

- Images stay as links to their original address; embedded (base64) images are replaced by their alt text.
- Merged table cells and complex Word lists may need manual cleanup.
- Markdown characters in the source text (such as `*`) are not escaped.

## Credit

The converter in `src/converter/` is adapted from
[clipboard2markdown](https://github.com/euangoddard/clipboard2markdown) (MIT, see `public/licenses.txt`).
