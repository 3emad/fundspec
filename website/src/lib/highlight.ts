/**
 * A very small JSON highlighter. It runs at build time for static code blocks
 * and in the browser for live output, so both look the same.
 */

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

/** Wrap JSON keys, strings, numbers and literals in spans. Input need not be valid JSON. */
export function highlightJson(text: string): string {
  let html = '';
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index;
    html += escapeHtml(text.slice(last, index));
    const [whole, string, colon, literal, number] = match;
    if (string !== undefined && colon !== undefined) {
      html += `<span class="tok-key">${escapeHtml(string)}</span>${colon}`;
    } else if (string !== undefined) {
      html += `<span class="tok-str">${escapeHtml(string)}</span>`;
    } else if (literal !== undefined) {
      html += `<span class="tok-lit">${literal}</span>`;
    } else if (number !== undefined) {
      html += `<span class="tok-num">${number}</span>`;
    }
    last = index + whole.length;
  }
  return html + escapeHtml(text.slice(last));
}
