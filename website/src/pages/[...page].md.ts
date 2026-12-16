import type { APIRoute, GetStaticPaths } from 'astro';
import { MARKDOWN_PAGES } from '../lib/markdown.ts';

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(MARKDOWN_PAGES).map(([page, text]) => ({ params: { page }, props: { text } }));

/** The Markdown version of an HTML page: `/examples/` is also at `/examples/index.md`. */
export const GET: APIRoute = ({ props }) =>
  new Response(props.text as string, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
