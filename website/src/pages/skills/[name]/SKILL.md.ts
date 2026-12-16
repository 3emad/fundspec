import type { APIRoute, GetStaticPaths } from 'astro';
import { FIND_NAME, findInvestorsMarkdown } from '../../../lib/find-investors.ts';
import { SKILL_NAME, skillMarkdown } from '../../../lib/skill.ts';

/**
 * Every agent skill, at /skills/<name>/SKILL.md, in the Agent Skills format.
 * The publishing skill is also served at its first address, /skill/SKILL.md.
 */
export const getStaticPaths: GetStaticPaths = () => [
  { params: { name: SKILL_NAME }, props: { text: skillMarkdown() } },
  { params: { name: FIND_NAME }, props: { text: findInvestorsMarkdown() } },
];

export const GET: APIRoute = ({ props }) =>
  new Response(props.text as string, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
