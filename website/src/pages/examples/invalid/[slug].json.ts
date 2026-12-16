import type { APIRoute, GetStaticPaths } from 'astro';
import { INVALID_EXAMPLES } from '../../../lib/sources.ts';

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(INVALID_EXAMPLES).map(([slug, text]) => ({ params: { slug }, props: { text } }));

/** The exact bytes of examples/invalid/<slug>.json. These files are broken on purpose. */
export const GET: APIRoute = ({ props }) =>
  new Response(props.text as string, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
