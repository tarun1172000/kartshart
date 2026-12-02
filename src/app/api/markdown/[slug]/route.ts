import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { PostStatus, DEFAULT_SITE_URL } from "@/lib/constants";
import { formatPostAsMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug.replace(/\.md$/i, "");

    await connectToDatabase();
    const post = await Post.findOne({
      slug: cleanSlug,
      status: PostStatus.PUBLISHED,
      allowIndex: { $ne: false },
    })
      .populate("categoryId", "name")
      .lean();

    if (!post) {
      return new NextResponse("# 404 — Article Not Found\n", {
        status: 404,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      });
    }

    const markdown = formatPostAsMarkdown(
      {
        title: (post as any).title,
        slug: (post as any).slug,
        excerpt: (post as any).excerpt,
        contentHtml: (post as any).contentHtml,
        contentText: (post as any).contentText,
        authorName: (post as any).authorName,
        categoryName: (post as any).categoryId?.name || "Editorial",
        tags: (post as any).tags,
        geoFocus: (post as any).geoFocus,
        language: (post as any).language,
        publishedAt: (post as any).publishedAt,
        updatedAt: (post as any).updatedAt,
        keyTakeaways: (post as any).keyTakeaways,
        faq: (post as any).faq,
      },
      DEFAULT_SITE_URL
    );

    return new NextResponse(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        "X-Robots-Tag": "index, follow",
      },
    });
  } catch (err) {
    console.error("Markdown endpoint error:", err);
    return new NextResponse("# Server Error\n", {
      status: 500,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }
}
