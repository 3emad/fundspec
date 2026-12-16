import { describe, expect, it } from 'vitest';
import schema from '../../spec/v0.1/schema.json';
import { CANONICAL_KEY_ORDER, formatProfile, validateText } from '@fundspec/validator';
import { SKILL_DESCRIPTION, SKILL_INSTALL, SKILL_NAME, SKILL_PROMPT, SKILL_URL, skillMarkdown } from '../src/lib/skill.ts';

const skill = skillMarkdown();
const [, frontmatter = '', body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(skill) ?? [];

describe('the agent skill', () => {
  it('starts with frontmatter that names and describes the skill', () => {
    expect(frontmatter.split('\n')).toEqual([`name: ${SKILL_NAME}`, `description: ${SKILL_DESCRIPTION}`]);
    expect(SKILL_NAME).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(SKILL_DESCRIPTION.length).toBeLessThan(1024);
    expect(SKILL_DESCRIPTION).not.toMatch(/[:#]\s|^['"\[{>|*&!%@`]/);
  });

  it('covers every member of the schema', () => {
    for (const member of Object.keys(schema.properties)) {
      if (member === 'extensions') continue;
      expect(body, member).toContain(`\`${member}\``);
    }
  });

  it('lists every value of every closed vocabulary', () => {
    const enums = [
      schema.properties.investor_type.enum,
      schema.properties.status.enum,
      schema.properties.stages.else.items.enum,
      schema.properties.business_models.else.items.enum,
      schema.properties.deal_types.else.items.enum,
      schema.properties.inbound.properties.policy.enum,
    ];
    for (const value of enums.flat()) expect(body, value).toContain(`\`${value}\``);
  });

  it('gives the member order the tools write', () => {
    const order = CANONICAL_KEY_ORDER.filter((key) => key !== 'extensions').map((key) => `\`${key}\``).join(', ');
    expect(body).toContain(order);
  });

  it('contains a minimal profile that validates and is written the way the tools write it', () => {
    const example = /```json\n([\s\S]*?)\n```/.exec(body)?.[1] ?? '';
    expect(validateText(example, { today: '2026-12-16' }).issues).toEqual([]);
    expect(formatProfile(JSON.parse(example))).toBe(`${example}\n`);
    expect(body).toContain('JSON.stringify(profile, null, 2)');
  });

  it('explains each inbound policy and what to do without a validator', () => {
    for (const policy of schema.properties.inbound.properties.policy.enum) expect(body).toContain('`' + policy + '` means');
    expect(body).toContain('say plainly that the schema check was not run');
  });

  it('tells the agent not to invent, publish or deploy on its own', () => {
    expect(body).toContain('Never invent the investor\'s criteria');
    expect(body).toContain('get explicit approval before you write it');
    expect(body).toContain('Do not commit, push or deploy unless the user asks you to');
    expect(body).toContain('Publish nothing confidential');
  });

  it('does not overclaim', () => {
    expect(body).toContain('not a registered standard');
    expect(body).not.toMatch(/IANA[- ]registered|officially|guarantee[sd]? (a|that)|will be discovered/i);
  });

  it('is fetched from the address the prompt and install command use', () => {
    expect(SKILL_PROMPT).toContain(SKILL_URL);
    expect(SKILL_INSTALL).toBe(`mkdir -p .claude/skills/${SKILL_NAME} && curl -fsSL ${SKILL_URL} -o .claude/skills/${SKILL_NAME}/SKILL.md`);
    expect(SKILL_URL).toBe('https://fundspec.org/skill/SKILL.md');
  });
});
