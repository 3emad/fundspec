import type { APIRoute, GetStaticPaths } from 'astro';
import { EXAMPLES } from '../../lib/sources.ts';

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(EXAMPLES).map(([slug, text]) => ({ params: { slug }, props: { text } }));

/** The exact bytes of examples/<slug>.json. */
export const GET: APIRoute = ({ props }) =>
  new Response(props.text as string, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
