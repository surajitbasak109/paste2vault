import { htmlToMarkdown, type Punctuation } from './converter';
import { fenceFor } from './converter/prepare';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const zone = $<HTMLDivElement>('#paste-zone');
const output = $<HTMLTextAreaElement>('#output');
const status = $<HTMLParagraphElement>('#status');
const stats = $<HTMLSpanElement>('#stats');
const result = $<HTMLElement>('#result');
const instructions = $<HTMLElement>('#instructions');
const ascii = $<HTMLInputElement>('#ascii');
const zoneHint = zone.textContent ?? '';
const STORAGE_KEY = 'paste2vault.punctuation';

// Storage can be blocked by the browser, so every access is guarded.
try {
  ascii.checked = localStorage.getItem(STORAGE_KEY) === 'ascii';
} catch {}
ascii.addEventListener('change', () => {
  try {
    localStorage.setItem(STORAGE_KEY, ascii.checked ? 'ascii' : 'typographic');
  } catch {}
});

function convert(data: DataTransfer): string {
  const punctuation: Punctuation = ascii.checked ? 'ascii' : 'typographic';
  const html = data.getData('text/html');
  const text = data.getData('text/plain').replace(/\r\n/g, '\n');

  // Code editors put syntax-coloured HTML on the clipboard; the plain text is the real code.
  if (data.types.includes('vscode-editor-data') && text) {
    const fence = fenceFor(text);
    return `${fence}\n${text.replace(/\n+$/, '')}\n${fence}`;
  }
  // Plain text is often Markdown already, so it is left untouched.
  return (html && htmlToMarkdown(html, punctuation)) || text;
}

function update(): void {
  const value = output.value;
  const lines = value ? value.split('\n').length : 0;
  stats.textContent = `${lines} ${lines === 1 ? 'line' : 'lines'}, ${value.length} characters`;
}

document.addEventListener('paste', (event) => {
  event.preventDefault();
  if (!event.clipboardData) return;

  try {
    const markdown = convert(event.clipboardData);
    if (!markdown) {
      status.textContent = 'No text found on the clipboard.';
      return;
    }
    const fromTouch = document.activeElement === zone && matchMedia('(pointer: coarse)').matches;
    // Replaces the selection, or inserts at the cursor.
    output.setRangeText(markdown, output.selectionStart, output.selectionEnd, 'end');
    result.hidden = false;
    instructions.hidden = true;
    update();
    status.textContent = 'Converted.';

    zone.blur();
    // Focusing on a touch device would open the keyboard over the result.
    if (!fromTouch) output.focus();
    output.setSelectionRange(0, output.value.length);
  } catch (error) {
    console.error(error);
    status.textContent = 'Could not convert that content.';
  }
});

zone.addEventListener('beforeinput', (event) => event.preventDefault());
zone.addEventListener('focus', () => (zone.textContent = ''));
zone.addEventListener('blur', () => (zone.textContent = zoneHint));
output.addEventListener('input', update);

$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    status.textContent = 'Copied. Paste it into Obsidian.';
  } catch {
    output.select();
    status.textContent = 'Automatic copy was blocked. Press Ctrl + C.';
  }
});

$('#clear').addEventListener('click', () => {
  output.value = '';
  result.hidden = true;
  instructions.hidden = false;
  status.textContent = 'Cleared.';
});
