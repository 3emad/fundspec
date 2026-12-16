import { describe, expect, it } from 'vitest';
import schema from '../../spec/v0.1/schema.json';
import { LINK_RELATION } from '../src/index.ts';
import { BUSINESS_MODELS, DEAL_TYPES, INBOUND_POLICIES, INVESTOR_TYPES, RECOMMENDED_SECTORS, REGION_CODES, REGION_NAMES, STAGES, STATUSES } from '../src/index.ts';
import { VALID_EXAMPLES, read } from './helpers.ts';

const spec = read('spec/v0.1/fundspec.md');

describe('the specification text stays in step with its sources', () => {
  const embedded = [...spec.matchAll(/<!-- example: (\S+) -->\n```json\n([\s\S]*?)\n```/g)];

  it('embeds every valid example', () => {
    expect(embedded.map((match) => match[1]).sort()).toEqual(VALID_EXAMPLES.map((name) => `examples/${name}`));
  });

  it.each(embedded.map((match) => [match[1]!, match[2]!]))('%s is embedded byte for byte', (path, body) => {
    expect(`${body}\n`).toBe(read(path));
  });

  it('documents every member in the schema', () => {
    for (const member of Object.keys(schema.properties)) {
      expect(spec, member).toContain(`### \`${member}\``);
    }
    expect(spec.match(/^### `[^`]+`$/gm)).toHaveLength(Object.keys(schema.properties).length);
  });

  it('marks the same members as required', () => {
    const table = spec.slice(spec.indexOf('### Members'), spec.indexOf('### `$schema`'));
    const required = [...table.matchAll(/\| \[`([^`]+)`\]\(#[^)]+\) \| \*\*yes\*\* \|/g)].map((match) => match[1]);
    expect(required.sort()).toEqual([...schema.required].sort());
  });

  it('documents every vocabulary value', () => {
    for (const value of [...INVESTOR_TYPES, ...STATUSES, ...STAGES, ...BUSINESS_MODELS, ...DEAL_TYPES, ...INBOUND_POLICIES, ...RECOMMENDED_SECTORS]) {
      expect(spec, value).toContain(`\`${value}\``);
    }
    for (const code of REGION_CODES) {
      expect(spec, code).toContain(`| \`${code}\` | ${REGION_NAMES[code]} |`);
    }
  });

  it('lists exactly the recommended sectors', () => {
    const line = spec.split('\n').find((candidate) => candidate.startsWith('`ai`, '))!;
    expect(line.split(', ').map((slug) => slug.replace(/`/g, ''))).toEqual([...RECOMMENDED_SECTORS]);
  });

  it('states the same limits as the schema', () => {
    expect(spec).toContain('1 to 200 characters');
    expect(schema.properties.name.maxLength).toBe(200);
    expect(spec).toContain('1 to 2,000 characters');
    expect(schema.properties.thesis.maxLength).toBe(2000);
    expect(spec).toContain('65,536 bytes');
    expect(spec).toContain(schema.properties.sectors.else.items.pattern);
  });

  it('names the same link relation type as the implementation', () => {
    expect(spec).toContain(`<link rel="${LINK_RELATION}" type="application/json"`);
    expect(spec).toContain(`rel="${LINK_RELATION}"\n`);
    expect(spec).toContain(`the link relation type \`${LINK_RELATION}\``);
  });

  it('does not claim registration, endorsement or adoption', () => {
    expect(spec).toContain('**not registered** with IANA');
    expect(spec).toContain('There is no registry of profiles');
    expect(spec).not.toMatch(/IANA[- ]registered|officially registered|is endorsed by/i);
  });
});
