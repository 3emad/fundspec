import type { APIRoute } from 'astro';
import { SCHEMA_TEXT } from '../../lib/sources.ts';

/** The exact bytes of spec/v0.1/schema.json. */
export const GET: APIRoute = () =>
  new Response(SCHEMA_TEXT, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
