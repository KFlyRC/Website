import type { APIRoute } from 'astro';

import { news } from '../data/news';
import { site } from '../data/site';

const XML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => XML_ESCAPE[char] ?? char);

const toRfc822 = (date: string) => new Date(`${date}T00:00:00+08:00`).toUTCString();

export const GET: APIRoute = ({ site: astroSite }) => {
  const base = astroSite ?? new URL('https://sadf.mscaome.top');
  const newsUrl = new URL('/news/', base).href;
  const feedUrl = new URL('/rss.xml', base).href;
  const posts = [...news].sort((a, b) => b.date.localeCompare(a.date));
  const lastBuildDate = posts[0] ? toRfc822(posts[0].date) : new Date().toUTCString();

  const items = posts
    .map((post) => {
      const link = new URL(`/news/${post.slug}/`, base).href;
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${toRfc822(post.date)}</pubDate>`,
        `      <category>${escapeXml(post.category)}</category>`,
        `      <description>${escapeXml(post.excerpt)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${site.clubName}(SADF) · 日志`)}</title>
    <link>${escapeXml(newsUrl)}</link>
    <description>${escapeXml(`${site.clubName}（${site.fullName}）的赛事、试飞、招新与实验室记录。`)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
