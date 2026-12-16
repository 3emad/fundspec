import type { APIRoute } from 'astro';
import { skillMarkdown } from '../../lib/skill.ts';

/** The agent skill, in the Agent Skills format: YAML frontmatter, then Markdown. */
export const GET: APIRoute = () =>
  new Response(skillMarkdown(), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
