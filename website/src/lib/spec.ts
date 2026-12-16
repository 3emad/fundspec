/**
 * Presentation passes over the HTML that Astro renders from the canonical
 * spec Markdown. They add nothing to the text: anchors on headings, JSON
 * highlighting, scrollable tables and marked-up BCP 14 key words.
 */

import { highlightJson } from './highlight.ts';

const KEYWORDS = /\b(MUST NOT|SHALL NOT|SHOULD NOT|NOT RECOMMENDED|MUST|REQUIRED|SHALL|SHOULD|RECOMMENDED|MAY|OPTIONAL)\b/g;

function decode(html: string): string {
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(?:x27|39);/g, "'")
    .replace(/&amp;/g, '&');
}

/** Mark key words in text, leaving tags, code and preformatted blocks alone. */
function markKeywords(html: string): string {
  let depth = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<(code|pre|a|h[1-6])\b/.test(part)) depth += 1;
        else if (/^<\/(code|pre|a|h[1-6])>/.test(part)) depth -= 1;
        return part;
      }
      return depth > 0 ? part : part.replace(KEYWORDS, '<span class="kw">$1</span>');
    })
    .join('');
}

export function decorateSpec(html: string): string {
  const withCode = html.replace(
    /<pre([^>]*)><code class="language-json">([\s\S]*?)<\/code><\/pre>/g,
    (_whole, attrs: string, body: string) => `<pre${attrs} tabindex="0"><code class="language-json">${highlightJson(decode(body))}</code></pre>`,
  );
  const withPre = withCode.replace(/<pre(?![^>]*tabindex)/g, '<pre tabindex="0"');
  const withAnchors = withPre.replace(
    /<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g,
    (_whole, level: string, id: string, inner: string) =>
      `<h${level} id="${id}">${inner}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`,
  );
  const withTables = withAnchors.replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, '</table></div>');
  return markKeywords(withTables);
}

export interface TocEntry {
  slug: string;
  text: string;
  children: { slug: string; text: string }[];
}

export function buildToc(headings: { depth: number; slug: string; text: string }[]): TocEntry[] {
  const toc: TocEntry[] = [];
  for (const heading of headings) {
    if (heading.depth === 2) toc.push({ slug: heading.slug, text: heading.text, children: [] });
    else if (heading.depth === 3) toc.at(-1)?.children.push({ slug: heading.slug, text: heading.text });
  }
  return toc;
}
