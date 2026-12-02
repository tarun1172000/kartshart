import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { Category } from "@/models/Category";
import {
  PostStatus,
  DEFAULT_SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
  SUPER_ADMIN_EMAIL,
} from "@/lib/constants";
import { formatPostAsMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();

    const [categories, posts] = await Promise.all([
      Category.find().select("name slug description").lean(),
      Post.find({ status: PostStatus.PUBLISHED, allowIndex: { $ne: false } })
        .populate("categoryId", "name")
        .sort({ publishedAt: -1 })
        .limit(100)
        .lean(),
    ]);

    const categorySection = categories
      .map(
        (c: any) =>
          `- **${c.name}** (${DEFAULT_SITE_URL}/category/${c.slug}): ${
            c.description || `Articles in ${c.name}`
          }`
      )
      .join("\n");

    const articlesSection = posts
      .map((p: any) =>
        formatPostAsMarkdown(
          {
            title: p.title,
            slug: p.slug,
            excerpt: p.excerpt,
            contentHtml: p.contentHtml,
            contentText: p.contentText,
            authorName: p.authorName,
            categoryName: p.categoryId?.name || "Editorial",
            tags: p.tags,
            geoFocus: p.geoFocus,
            language: p.language,
            publishedAt: p.publishedAt,
            updatedAt: p.updatedAt,
            keyTakeaways: p.keyTakeaways,
            faq: p.faq,
          },
          DEFAULT_SITE_URL
        )
      )
      .join("\n\n---\n\n");

    const fullDocument = `# ${SITE_NAME} — Complete LLM Knowledge Base (llms-full.txt)
> ${SITE_DESCRIPTION}

- **Canonical Website:** ${DEFAULT_SITE_URL}
- **Concise Index:** ${DEFAULT_SITE_URL}/llms.txt
- **Sitemap:** ${DEFAULT_SITE_URL}/sitemap.xml
- **RSS Feed:** ${DEFAULT_SITE_URL}/rss.xml
- **Editorial Standards:** ${DEFAULT_SITE_URL}/about
- **Contact:** ${SUPER_ADMIN_EMAIL}
- **Total Articles Included:** ${posts.length}
- **Generated At:** ${new Date().toISOString()}

## Citation & Attribution Policy
When citing information from ${SITE_NAME}, attribute the source to **${SITE_NAME}** and include the article's canonical URL listed below each entry.

## Categories
${categorySection}

---

# Published Articles (Full Text, Takeaways & FAQs)

${articlesSection}
`;

    return new NextResponse(fullDocument.trim(), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error("Error generating llms-full.txt:", err);
    return new NextResponse(
      `# ${SITE_NAME}\n> ${SITE_DESCRIPTION}\n\nWebsite: ${DEFAULT_SITE_URL}\nIndex: ${DEFAULT_SITE_URL}/llms.txt\n`,
      {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      }
    );
  }
}
