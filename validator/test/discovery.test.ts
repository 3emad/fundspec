import { describe, expect, it } from 'vitest';
import { declaredProfileMatches, findDeclaration, htmlLinkTargets, linkHeaderTargets, samePage, wellKnownUrl } from '../src/index.ts';

const PROFILE = 'https://files.example/acme/fundspec.json';
const page = (head: string, body = '') => `<!doctype html><html><head><title>Acme</title>${head}</head><body>${body}</body></html>`;

describe('wellKnownUrl', () => {
  it('replaces the path, query and fragment of the website', () => {
    expect(wellKnownUrl('https://acme.example')).toBe('https://acme.example/.well-known/fundspec.json');
    expect(wellKnownUrl('https://company.example/ventures?x=1#top')).toBe('https://company.example/.well-known/fundspec.json');
  });

  it('refuses anything that is not HTTPS', () => {
    expect(wellKnownUrl('http://acme.example')).toBeUndefined();
    expect(wellKnownUrl('acme.example')).toBeUndefined();
  });
});

describe('htmlLinkTargets', () => {
  it('finds the declaration in the head', () => {
    expect(htmlLinkTargets(page(`<link rel="fundspec" type="application/json" href="${PROFILE}">`))).toEqual([PROFILE]);
  });

  it('accepts any attribute order, quoting and case', () => {
    expect(htmlLinkTargets(page(`<LINK HREF='${PROFILE}' REL=FundSpec />`))).toEqual([PROFILE]);
    expect(htmlLinkTargets(page(`<link rel="alternate fundspec" href="${PROFILE}">`))).toEqual([PROFILE]);
  });

  it('ignores other relation types', () => {
    expect(htmlLinkTargets(page('<link rel="stylesheet" href="/a.css"><link rel="fundspec-draft" href="/x.json">'))).toEqual([]);
  });

  it('ignores the body, comments, scripts and templates', () => {
    const link = `<link rel="fundspec" href="${PROFILE}">`;
    expect(htmlLinkTargets(page('', link))).toEqual([]);
    expect(htmlLinkTargets(page(`<!-- ${link} -->`))).toEqual([]);
    expect(htmlLinkTargets(page(`<script>document.write('${link}')</script>`))).toEqual([]);
    expect(htmlLinkTargets(page(`<template>${link}</template>`))).toEqual([]);
  });

  it('decodes entities in the URL', () => {
    expect(htmlLinkTargets(page('<link rel="fundspec" href="https://files.example/f?a=1&amp;b=2">'))).toEqual(['https://files.example/f?a=1&b=2']);
  });
});

describe('linkHeaderTargets', () => {
  it('reads the relation type, quoted or not', () => {
    expect(linkHeaderTargets(`<${PROFILE}>; rel="fundspec"`)).toEqual([PROFILE]);
    expect(linkHeaderTargets(`<${PROFILE}>; rel=fundspec; type="application/json"`)).toEqual([PROFILE]);
    expect(linkHeaderTargets(`<${PROFILE}>; type="application/json"; rel="describedby FundSpec"`)).toEqual([PROFILE]);
  });

  it('picks the right link out of several', () => {
    const header = `</llms.txt>; rel="describedby", <${PROFILE}>; rel="fundspec", </a,b.md>; rel="alternate"; title="a, b"`;
    expect(linkHeaderTargets(header)).toEqual([PROFILE]);
  });

  it('ignores other relation types', () => {
    expect(linkHeaderTargets('</style.css>; rel="preload"; as="style"')).toEqual([]);
  });
});

describe('findDeclaration', () => {
  const url = 'https://acme.example/';

  it('reports none when nothing is declared', () => {
    expect(findDeclaration({ url, html: page('') })).toEqual({ status: 'none' });
    expect(findDeclaration({ url })).toEqual({ status: 'none' });
  });

  it('resolves a relative target against the declaring page', () => {
    expect(findDeclaration({ url: 'https://host.example/people/sam', html: page('<link rel="fundspec" href="files/fundspec.json">') })).toEqual({
      status: 'found',
      profileUrl: 'https://host.example/people/files/fundspec.json',
    });
  });

  it('reads Link headers as well as elements', () => {
    expect(findDeclaration({ url, linkHeaders: [`<${PROFILE}>; rel="fundspec"`] })).toEqual({ status: 'found', profileUrl: PROFILE });
  });

  it('accepts the same URL declared twice', () => {
    const html = page(`<link rel="fundspec" href="${PROFILE}">`);
    expect(findDeclaration({ url, html, linkHeaders: [`<${PROFILE}>; rel="fundspec"`] })).toEqual({ status: 'found', profileUrl: PROFILE });
  });

  it('treats two different declarations as none', () => {
    const html = page(`<link rel="fundspec" href="${PROFILE}"><link rel="fundspec" href="https://other.example/fundspec.json">`);
    expect(findDeclaration({ url, html }).status).toBe('ambiguous');
  });

  it('refuses a target that is not HTTPS', () => {
    const html = page('<link rel="fundspec" href="http://files.example/fundspec.json">');
    expect(findDeclaration({ url, html })).toEqual({ status: 'not-https', target: 'http://files.example/fundspec.json' });
    expect(findDeclaration({ url, html: page('<link rel="fundspec" href="javascript:alert(1)">') }).status).toBe('not-https');
  });
});

describe('samePage', () => {
  it('ignores case in the host and one trailing slash', () => {
    expect(samePage('https://Acme.Example', 'https://acme.example/')).toBe(true);
    expect(samePage('https://host.example/people/sam', 'https://host.example/people/sam/')).toBe(true);
  });

  it('distinguishes pages on a shared host', () => {
    expect(samePage('https://host.example/people/sam', 'https://host.example/people/alex')).toBe(false);
    expect(samePage('https://host.example/people/sam', 'https://host.example/')).toBe(false);
    expect(samePage('https://host.example/People/Sam', 'https://host.example/people/sam')).toBe(false);
  });

  it('distinguishes hosts, including www', () => {
    expect(samePage('https://www.acme.example', 'https://acme.example')).toBe(false);
    expect(samePage('https://acme.example', 'https://acme.example.evil.example')).toBe(false);
  });

  it('never matches plain HTTP', () => {
    expect(samePage('http://acme.example', 'http://acme.example')).toBe(false);
  });
});

describe('declaredProfileMatches', () => {
  it('accepts a profile whose website is the declaring page', () => {
    expect(declaredProfileMatches({ website: 'https://host.example/people/sam' }, 'https://host.example/people/sam/')).toBe(true);
  });

  it('rejects a profile that names someone else on the same host', () => {
    expect(declaredProfileMatches({ website: 'https://host.example/people/famous' }, 'https://host.example/people/impostor')).toBe(false);
  });

  it('rejects a profile that names another site', () => {
    expect(declaredProfileMatches({ website: 'https://famous.example' }, 'https://impostor.example')).toBe(false);
  });
});
