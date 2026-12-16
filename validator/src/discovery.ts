/**
 * Discovery helpers for FundSpec v0.1 (the "Discovery" section of the
 * specification). They work on text the caller has already retrieved; this
 * module makes no network requests.
 *
 * A profile is found in one of two ways:
 *
 *   1. at /.well-known/fundspec.json on the investor's host, or
 *   2. by link discovery: the page at the investor's website declares the
 *      profile's URL with the link relation type "fundspec".
 */

import { LINK_RELATION, WELL_KNOWN_PATH } from './vocab.ts';

/** The well-known URL for an investor's website, or undefined if the website is not an HTTPS URL. */
export function wellKnownUrl(website: string): string | undefined {
  const url = parseHttps(website);
  return url ? `${url.origin}${WELL_KNOWN_PATH}` : undefined;
}

function parseHttps(value: string, base?: string): URL | undefined {
  try {
    const url = new URL(value, base);
    return url.protocol === 'https:' ? url : undefined;
  } catch {
    return undefined;
  }
}

function hasRelation(rel: string): boolean {
  return rel
    .split(/\s+/)
    .some((token) => token.toLowerCase() === LINK_RELATION);
}

/** Targets of `Link` header fields (RFC 8288) whose relation type is "fundspec". */
export function linkHeaderTargets(header: string): string[] {
  const targets: string[] = [];
  // One field value may carry several links, separated by commas outside <...> and quotes.
  for (const match of header.matchAll(/<([^>]*)>((?:\s*;\s*[^;,="\s]+(?:\s*=\s*(?:"(?:\\.|[^"\\])*"|[^;,\s]*))?)*)/g)) {
    const [, target = '', params = ''] = match;
    const rel = /;\s*rel\s*=\s*(?:"([^"]*)"|([^;,\s]*))/i.exec(params);
    if (rel && hasRelation(rel[1] ?? rel[2] ?? '')) targets.push(target.trim());
  }
  return targets;
}

function attributes(tag: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const match of tag.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    const name = match[1]!.toLowerCase();
    if (!(name in found)) found[name] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return found;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#(?:x27|39);/gi, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/**
 * Targets of `<link rel="fundspec">` elements in the head of an HTML document
 * as served. Scripts are not run, and comments and the body are ignored.
 */
export function htmlLinkTargets(html: string): string[] {
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
  const bodyStart = withoutComments.search(/<\/head\s*>|<body[\s>]/i);
  const head = bodyStart === -1 ? withoutComments : withoutComments.slice(0, bodyStart);
  const inert = head.replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, '');
  const targets: string[] = [];
  for (const match of inert.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = attributes(match[1] ?? '');
    if (attrs.href && hasRelation(attrs.rel ?? '')) targets.push(attrs.href.trim());
  }
  return targets;
}

export interface DeclaringPage {
  /** The URL the consumer first requested: the investor's website. */
  url: string;
  /** The page's HTML as served, if it is an HTML document. */
  html?: string;
  /** The value of each `Link` header field on the response. */
  linkHeaders?: string[];
}

export type Declaration =
  | { status: 'found'; profileUrl: string }
  | { status: 'none' }
  | { status: 'ambiguous'; candidates: string[] }
  | { status: 'not-https'; target: string };

/**
 * Find the profile a page declares. `Link` header fields are read before
 * `link` elements. A page that declares more than one distinct URL declares
 * none, and a target that is not HTTPS after resolution is refused.
 */
export function findDeclaration(page: DeclaringPage): Declaration {
  const raw = [...(page.linkHeaders ?? []).flatMap(linkHeaderTargets), ...(page.html === undefined ? [] : htmlLinkTargets(page.html))];
  if (raw.length === 0) return { status: 'none' };

  const resolved: string[] = [];
  for (const target of raw) {
    const url = parseHttps(target, page.url);
    if (!url) return { status: 'not-https', target };
    if (!resolved.includes(url.href)) resolved.push(url.href);
  }
  if (resolved.length > 1) return { status: 'ambiguous', candidates: resolved };
  return { status: 'found', profileUrl: resolved[0]! };
}

/**
 * True when two URLs name the same page for link discovery: equal scheme,
 * host (without regard to case) and path, ignoring one trailing "/".
 * Queries and fragments are not compared; a valid `website` has neither.
 */
export function samePage(a: string, b: string): boolean {
  const first = parseHttps(a);
  const second = parseHttps(b);
  if (!first || !second) return false;
  const path = (url: URL) => url.pathname.replace(/\/$/, '');
  return first.host === second.host && path(first) === path(second);
}

/**
 * Whether a profile retrieved through link discovery may be attributed to the
 * page that declared it: its `website` member must name that page.
 */
export function declaredProfileMatches(profile: { website: string }, declaringPageUrl: string): boolean {
  return samePage(profile.website, declaringPageUrl);
}
