import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { PostStatus, SITE_NAME, SITE_DESCRIPTION, DEFAULT_SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  await connectToDatabase();

  const posts = await Post.find({
    status: PostStatus.PUBLISHED,
    allowIndex: { $ne: false },
  })
    .populate("categoryId", "name")
    .sort({ publishedAt: -1 })
    .limit(40)
    .lean();

  const baseUrl = DEFAULT_SITE_URL;

  const rssItems = posts
    .map((post: any) => {
      const categoryName = post.categoryId?.name || "General";
      const pubDate = post.publishedAt
        ? new Date(post.publishedAt).toUTCString()
        : new Date().toUTCString();
      const postUrl = `${baseUrl}/blog/${post.slug}`;

      return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <description><![CDATA[${post.excerpt}]]></description>
      <content:encoded><![CDATA[${post.contentHtml || post.excerpt}]]></content:encoded>
      <category><![CDATA[${categoryName}]]></category>
      <author><![CDATA[${post.authorName || "Kartshart Editorial Desk"}]]></author>
      <pubDate>${pubDate}</pubDate>${
        post.coverImageUrl
          ? `\n      <media:content url="${escapeXml(post.coverImageUrl)}" medium="image" />`
          : ""
      }
    </item>`;
    })
    .join("\n");

  const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${baseUrl}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${rssItems}
  </channel>
</rss>`;

  return new NextResponse(rssFeed.trim(), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
