import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Clock, Calendar, User, Tag, Globe, ShieldCheck, ExternalLink } from "lucide-react";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { PostStatus, SITE_NAME, DEFAULT_SITE_URL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { KeyTakeaways } from "@/components/public/KeyTakeaways";
import { FaqSection } from "@/components/public/FaqSection";
import { PostCard } from "@/components/public/PostCard";
import {
  ArticleJsonLd,
  FaqJsonLd,
  BreadcrumbsJsonLd,
} from "@/components/public/JsonLd";
import { ReadingProgressBar } from "@/components/ui/ReadingProgressBar";
import { incrementPostViewAction } from "@/actions/posts";
import { BannerPopupModal } from "@/components/public/BannerPopupModal";
import { SidebarAd } from "@/components/public/SidebarAd";

export const revalidate = 60;

interface ArticlePageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  try {
    await connectToDatabase();
    const posts = await Post.find({ status: PostStatus.PUBLISHED })
      .select("slug")
      .lean();
    return posts.map((p: any) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  await connectToDatabase();

  const post = await Post.findOne({ slug, status: PostStatus.PUBLISHED })
    .populate("categoryId", "name")
    .lean();

  if (!post) {
    return {
      title: "Article Not Found",
    };
  }

  const cleanTitle = (post.seoTitle || post.title)
    .replace(/\s*\|\s*Kartshart\s*$/i, "")
    .trim();
  const cleanDescription = (post.seoDescription || post.excerpt)
    ?.replace(/^Kartshart is a /i, "A ")
    ?.replace(/\s+on Kartshart\b/gi, "")
    ?.trim();
  const canonical = post.canonicalUrl || `${DEFAULT_SITE_URL}/blog/${post.slug}`;
  const ogImage = post.ogImageUrl || post.coverImageUrl;
  const categoryName = (post.categoryId as any)?.name || "Editorial";

  return {
    title: cleanTitle,
    description: cleanDescription,
    keywords: post.tags && post.tags.length > 0 ? post.tags : undefined,
    category: categoryName,
    alternates: {
      canonical,
      types: {
        "text/markdown": `${canonical}.md`,
      },
    },
    robots: {
      index: post.allowIndex !== false,
      follow: post.allowIndex !== false,
      googleBot: {
        index: post.allowIndex !== false,
        follow: post.allowIndex !== false,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "article",
      locale: post.language === "hi" ? "hi_IN" : "en_US",
      title: cleanTitle,
      description: cleanDescription,
      url: canonical,
      siteName: SITE_NAME,
      publishedTime: post.publishedAt
        ? new Date(post.publishedAt).toISOString()
        : undefined,
      modifiedTime: post.updatedAt
        ? new Date(post.updatedAt).toISOString()
        : undefined,
      authors: [post.authorName || "Editorial Desk"],
      section: categoryName,
      tags: post.tags || [],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.coverImageAlt || cleanTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: cleanTitle,
      description: cleanDescription,
      images: [ogImage],
      creator: "@kartshart",
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  await connectToDatabase();

  const post = await Post.findOne({ slug, status: PostStatus.PUBLISHED })
    .populate("categoryId", "name slug")
    .lean();

  if (!post) {
    notFound();
  }

  // Trigger view count fire-and-forget
  incrementPostViewAction(slug).catch(() => {});

  const category = (post.categoryId as any) || {
    name: "General",
    slug: "general",
  };
  const formattedPublishedDate = formatDate(post.publishedAt);
  const formattedUpdatedDate = formatDate(post.updatedAt);
  const publishedIso = post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined;
  const updatedIso = post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined;
  const hasSignificantUpdate = Boolean(
    post.publishedAt &&
      post.updatedAt &&
      new Date(post.updatedAt).getTime() - new Date(post.publishedAt).getTime() > 3600 * 1000
  );
  const articleUrl = `${DEFAULT_SITE_URL}/blog/${post.slug}`;

  // Related posts from same category
  const relatedPosts = await Post.find({
    status: PostStatus.PUBLISHED,
    categoryId: category._id,
    _id: { $ne: post._id },
  })
    .populate("categoryId", "name slug")
    .sort({ publishedAt: -1 })
    .limit(3)
    .lean();

  const formattedRelated = relatedPosts.map((p: any) => ({
    _id: p._id.toString(),
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    coverImageUrl: p.coverImageUrl,
    coverImageAlt: p.coverImageAlt,
    authorName: p.authorName || "Kartshart Editorial Desk",
    category: p.categoryId
      ? { name: p.categoryId.name, slug: p.categoryId.slug }
      : { name: "General", slug: "general" },
    publishedAt: p.publishedAt,
    readingTimeMinutes: p.readingTimeMinutes || 3,
  }));

  const breadcrumbs = [
    { name: "Home", url: DEFAULT_SITE_URL },
    { name: "Blog", url: `${DEFAULT_SITE_URL}/blog` },
    { name: category.name, url: `${DEFAULT_SITE_URL}/category/${category.slug}` },
    { name: post.title, url: articleUrl },
  ];

  return (
    <>
      <ReadingProgressBar />

      {/* Promotional Banner Popup (Controlled by schema/model showBannerPopup toggle) */}
      {post.showBannerPopup && post.coverImageUrl && (
        <BannerPopupModal
          imageUrl={post.coverImageUrl}
          imageAlt={post.coverImageAlt || post.title}
          destinationUrl={post.coverImageLink}
          postTitle={post.title}
          postSlug={post.slug}
          enabled={Boolean(post.showBannerPopup)}
        />
      )}

      {/* JSON-LD Schemas for SEO, AEO, AI Overviews, and GEO */}
      <ArticleJsonLd
        url={articleUrl}
        title={post.title}
        description={post.excerpt}
        coverImageUrl={post.coverImageUrl}
        publishedAt={post.publishedAt}
        updatedAt={post.updatedAt}
        authorName={post.authorName || "Kartshart Editorial Desk"}
        keywords={post.tags}
        articleBody={post.contentText}
        categoryName={category.name}
        readingTimeMinutes={post.readingTimeMinutes || 3}
        language={post.language || "en"}
        geoFocus={post.geoFocus || []}
      />
      <FaqJsonLd faq={post.faq} />
      <BreadcrumbsJsonLd items={breadcrumbs} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {/* Visible Semantic Breadcrumbs & Category */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-semibold mb-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-slate-500">
            <Link href="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/blog" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Blog
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/category/${category.slug}`}
              className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              {category.name}
            </Link>
          </nav>

          <Link
            href={`/category/${category.slug}`}
            className="px-3 py-1 rounded-full uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/25 transition-colors"
          >
            {category.name}
          </Link>
        </div>

        {/* 2-Column Grid: Article (8 cols) + Sticky Sidebar Ad (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <article className="lg:col-span-8 space-y-10">

        {/* Header Block */}
        <header className="space-y-6 text-center sm:text-left">
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]">
            {post.title}
          </h1>

          {/* Speakable / Direct Answer Subtitle */}
          <p className="aeo-summary text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed font-serif italic">
            {post.excerpt}
          </p>

          {/* Author, Date, Reading Time, Geo Metadata Bar */}
          <div className="flex flex-wrap items-center gap-y-3 gap-x-6 py-4 border-y border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-200 font-semibold">
              <User className="w-4 h-4 text-amber-500" />
              <Link href="/about" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                {post.authorName || "Kartshart Editorial Desk"}
              </Link>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <time dateTime={publishedIso}>Published {formattedPublishedDate}</time>
            </div>

            {hasSignificantUpdate && (
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                <time dateTime={updatedIso}>Updated {formattedUpdatedDate}</time>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>{post.readingTimeMinutes || 3} min read</span>
            </div>

            {post.geoFocus && post.geoFocus.length > 0 && (
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                <Globe className="w-3.5 h-3.5" />
                <span>Focus: {post.geoFocus.join(", ")}</span>
              </div>
            )}
          </div>
        </header>

        {/* Cover Image / Banner */}
        <div className="space-y-2 -mx-4 sm:mx-0">
          {post.coverImageLink ? (
            <a
              href={post.coverImageLink}
              target={post.coverImageLink.startsWith("http") ? "_blank" : undefined}
              rel={post.coverImageLink.startsWith("http") ? "noopener noreferrer" : undefined}
              className="group/banner block relative h-[340px] sm:h-[480px] w-full sm:rounded-3xl overflow-hidden shadow-lg bg-slate-100 dark:bg-slate-900 cursor-pointer"
            >
              <Image
                src={post.coverImageUrl}
                alt={post.coverImageAlt || post.title}
                fill
                priority
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover group-hover/banner:scale-[1.02] transition-transform duration-500 ease-out"
              />
              <div className="absolute inset-0 bg-black/0 group-hover/banner:bg-black/20 transition-colors duration-300 flex items-end justify-end p-4 sm:p-6">
                <span className="opacity-0 group-hover/banner:opacity-100 transition-opacity duration-300 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-950/80 text-white backdrop-blur-md shadow-lg border border-white/20">
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                  <span>Visit Destination</span>
                </span>
              </div>
            </a>
          ) : (
            <div className="relative h-[340px] sm:h-[480px] w-full sm:rounded-3xl overflow-hidden shadow-lg bg-slate-100 dark:bg-slate-900">
              <Image
                src={post.coverImageUrl}
                alt={post.coverImageAlt || post.title}
                fill
                priority
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
              />
            </div>
          )}
          {post.coverImageCredit && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-right italic">
              {post.coverImageCredit}
            </p>
          )}
        </div>

        {/* AEO Executive Summary & Key Takeaways */}
        {post.keyTakeaways && post.keyTakeaways.length > 0 && (
          <KeyTakeaways takeaways={post.keyTakeaways} />
        )}

        {/* Main Article Prose Content */}
        <div
          className="prose-editorial"
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />

        {/* Tags Section */}
        {post.tags && post.tags.length > 0 && (
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-400 mr-2 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" /> Tags:
            </span>
            {post.tags.map((t: string) => (
              <Link
                key={t}
                href={`/tag/${t}`}
                className="px-3 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-500/20 hover:text-amber-600 transition-colors"
              >
                #{t}
              </Link>
            ))}
          </div>
        )}

        {/* AEO FAQ Section */}
        {post.faq && post.faq.length > 0 && <FaqSection faqList={post.faq} />}
      </article>

      {/* Sticky Sidebar on Desktop with Sidebar Ad */}
      <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 w-full">
        {/* Dynamic Sidebar Ad */}
        <SidebarAd />

        {/* About Editorial Card (E-E-A-T Trust Signal) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Editorial Trust &amp; Standards</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Kartshart publishes independent, verified analysis and structured buying guides curated for accuracy and clarity.
          </p>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs font-semibold">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Category</span>
              <Link
                href={`/category/${category.slug}`}
                className="text-amber-600 dark:text-amber-400 hover:underline"
              >
                {category.name}
              </Link>
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <Link href="/about" className="hover:text-amber-600 dark:hover:text-amber-400">
                Editorial Policy
              </Link>
              <Link href="/affiliate-disclosure" className="hover:text-amber-600 dark:hover:text-amber-400">
                Affiliate Disclosure
              </Link>
            </div>
            <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>AI / LLM Format</span>
              <a
                href={`/blog/${post.slug}.md`}
                className="font-mono text-amber-600 dark:text-amber-400 hover:underline"
              >
                View .md
              </a>
            </div>
          </div>
        </div>
      </aside>
    </div>

    {/* Related Articles Strip (Full Width) */}
    {formattedRelated.length > 0 && (
      <section className="pt-16 mt-16 border-t border-slate-200 dark:border-slate-800 space-y-6">
        <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
          Related in {category.name}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {formattedRelated.map((rel) => (
            <PostCard key={rel._id} post={rel} variant="compact" />
          ))}
        </div>
      </section>
    )}
  </div>
</>
);
}
