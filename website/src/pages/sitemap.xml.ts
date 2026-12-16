import type { APIRoute } from 'astro';
import { ROUTES, SITE_URL } from '../lib/site.ts';

export const GET: APIRoute = () => {
  const urls = ROUTES.map((route) => `  <url><loc>${SITE_URL}${route}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
