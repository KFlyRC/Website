import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://sadf.mscaome.top');
  const sitemap = new URL('/sitemap-index.xml', base).href;
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /cms',
    'Disallow: /api/',
    '',
    `Sitemap: ${sitemap}`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
