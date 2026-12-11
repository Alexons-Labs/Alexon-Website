import { postHref, sortedPosts } from "@/lib/insights";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 feed of Insights posts, built once at deploy time. */
export function GET() {
  const posts = sortedPosts();
  const feed = `${SITE_URL}/insights/rss.xml`;
  const items = posts
    .map((p) => {
      const url = `${SITE_URL}${postHref(p)}`;
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(p.excerpt)}</description>
      <category>${esc(p.tag)}</category>
      <pubDate>${new Date(`${p.date}T09:00:00+05:30`).toUTCString()}</pubDate>
      <enclosure url="${SITE_URL}${p.image}" type="image/jpeg" length="0" />
    </item>`;
    })
    .join("\n");

  const updated = posts[0] ? new Date(`${posts[0].date}T09:00:00+05:30`).toUTCString() : new Date().toUTCString();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Alexons Insights</title>
    <link>${SITE_URL}/insights</link>
    <description>Notes from the Alexons studio on performance, motion, 3D and AI on the web.</description>
    <language>en</language>
    <lastBuildDate>${updated}</lastBuildDate>
    <atom:link href="${feed}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
