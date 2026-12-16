import type { APIRoute } from 'astro';
import { SPEC_MARKDOWN } from '../../../lib/sources.ts';

/** The exact bytes of spec/v0.1/fundspec.md. */
export const GET: APIRoute = () =>
  new Response(SPEC_MARKDOWN, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
