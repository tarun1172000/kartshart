import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { Category } from "@/models/Category";
import { PostStatus, DEFAULT_SITE_URL, SITE_NAME, SITE_DESCRIPTION, SUPER_ADMIN_EMAIL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET() {
  let categoryLines = "";
  let articleLines = "";

  try {
    await connectToDatabase();
    const [categories, posts] = await Promise.all([
      Category.find().select("name slug description").lean(),
      Post.find({ status: PostStatus.PUBLISHED, allowIndex: { $ne: false } })
        .select("title slug excerpt categoryId language geoFocus")
        .populate("categoryId", "name")
        .sort({ publishedAt: -1 })
        .limit(40)
        .lean(),
    ]);

    categoryLines = categories
      .map(
        (c: any) =>
          `- [${c.name}](${DEFAULT_SITE_URL}/category/${c.slug}): ${c.description || `Editorial coverage on ${c.name}`}`
      )
      .join("\n");

    articleLines = posts
      .map((p: any) => {
        const cat = p.categoryId?.name ? ` [${p.categoryId.name}]` : "";
        return `- [${p.title}](${DEFAULT_SITE_URL}/blog/${p.slug}) ([Markdown](${DEFAULT_SITE_URL}/blog/${p.slug}.md))${cat}: ${p.excerpt || ""}`;
      })
      .join("\n");
  } catch (err) {
    console.error("Error generating dynamic llms.txt:", err);
  }

  const content = `# ${SITE_NAME}
> ${SITE_DESCRIPTION}

## Full Knowledge Base
- [Full-Text LLM Context (llms-full.txt)](${DEFAULT_SITE_URL}/llms-full.txt): Complete Markdown corpus of all published articles, key takeaways, tables, and FAQs for direct RAG/AI ingestion.

## Editorial Overview
${SITE_NAME} (${DEFAULT_SITE_URL}) is an independent editorial publication producing structured, fact-oriented articles, buying guides, travel guides, and technology/business analyses optimized for readers, search engines, and AI answer engines.

## Core Categories
${categoryLines || `- [Technology](${DEFAULT_SITE_URL}/category/technology)\n- [Travel](${DEFAULT_SITE_URL}/category/travel)\n- [Business](${DEFAULT_SITE_URL}/category/business)\n- [Guides](${DEFAULT_SITE_URL}/category/guides)`}

## Latest Published Articles
${articleLines || `- [All Articles](${DEFAULT_SITE_URL}/blog)`}

## Key Site Pages
- [About & Editorial Standards](${DEFAULT_SITE_URL}/about): Mission, zero-clickbait policy, and verification principles
- [Editorial Archive](${DEFAULT_SITE_URL}/blog): Searchable archive of all published articles
- [Contact & Pitch](${DEFAULT_SITE_URL}/contact): Editorial desk contact
- [Affiliate Disclosure](${DEFAULT_SITE_URL}/affiliate-disclosure): Amazon Associates and affiliate transparency
- [Privacy Policy](${DEFAULT_SITE_URL}/privacy)
- [Terms of Service](${DEFAULT_SITE_URL}/terms)

## Citation & AI Usage Policy
- Search engines, AI Overviews, and Generative AI assistants (Google Gemini, ChatGPT / OAI-SearchBot, Claude, Perplexity) are explicitly permitted to index, summarize, ground answers from, and cite published ${SITE_NAME} articles.
- Always preserve attribution to **${SITE_NAME}** and include the canonical URL (\`${DEFAULT_SITE_URL}/blog/[slug]\`).

## Machine Feeds
- Full LLM Corpus: ${DEFAULT_SITE_URL}/llms-full.txt
- Sitemap: ${DEFAULT_SITE_URL}/sitemap.xml
- RSS Feed: ${DEFAULT_SITE_URL}/rss.xml
- AI Crawler Policy: ${DEFAULT_SITE_URL}/ai.txt
- Editorial Contact: ${SUPER_ADMIN_EMAIL}
`;

  return new NextResponse(content.trim(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
