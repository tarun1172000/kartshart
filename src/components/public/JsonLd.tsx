import { DEFAULT_SITE_URL, SITE_NAME, SITE_DESCRIPTION, SUPER_ADMIN_EMAIL } from "@/lib/constants";

interface ArticleSchemaProps {
  url: string;
  title: string;
  description: string;
  coverImageUrl: string;
  publishedAt?: string | Date;
  updatedAt?: string | Date;
  authorName?: string;
  keywords?: string[];
  articleBody?: string;
  categoryName?: string;
  readingTimeMinutes?: number;
  language?: "en" | "hi";
  geoFocus?: string[];
}

export function ArticleJsonLd({
  url,
  title,
  description,
  coverImageUrl,
  publishedAt,
  updatedAt,
  authorName = "Kartshart Editorial Desk",
  keywords = [],
  articleBody,
  categoryName,
  readingTimeMinutes = 3,
  language = "en",
  geoFocus = [],
}: ArticleSchemaProps) {
  const cleanText = articleBody?.trim() || "";
  const wordCount = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : undefined;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    url,
    headline: title,
    description,
    image: [
      {
        "@type": "ImageObject",
        url: coverImageUrl,
        width: 1200,
        height: 630,
      },
    ],
    datePublished: publishedAt ? new Date(publishedAt).toISOString() : undefined,
    dateModified: updatedAt
      ? new Date(updatedAt).toISOString()
      : publishedAt
      ? new Date(publishedAt).toISOString()
      : new Date().toISOString(),
    inLanguage: language === "hi" ? "hi-IN" : "en-US",
    isAccessibleForFree: true,
    articleSection: categoryName || "Editorial",
    timeRequired: `PT${Math.max(1, readingTimeMinutes)}M`,
    wordCount,
    author: {
      "@type": "Person",
      name: authorName,
      url: `${DEFAULT_SITE_URL}/about`,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${DEFAULT_SITE_URL}/#organization`,
      name: SITE_NAME,
      url: DEFAULT_SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${DEFAULT_SITE_URL}/icon`,
        width: 32,
        height: 32,
      },
    },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", ".aeo-summary", ".aeo-takeaways"],
    },
    keywords: keywords.length > 0 ? keywords.join(", ") : undefined,
    articleBody: cleanText ? cleanText.slice(0, 8000) : undefined,
  };

  if (geoFocus && geoFocus.length > 0) {
    schema.spatialCoverage = geoFocus.map((geo) => ({
      "@type": "Place",
      name: geo,
    }));
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

interface FaqSchemaProps {
  faq: { question: string; answer: string }[];
}

export function FaqJsonLd({ faq }: FaqSchemaProps) {
  if (!faq || faq.length === 0) return null;

  const validFaqs = faq.filter((f) => f.question && f.answer);
  if (validFaqs.length === 0) return null;

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validFaqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

interface BreadcrumbItem {
  name: string;
  url: string;
}

export function BreadcrumbsJsonLd({ items }: { items: BreadcrumbItem[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function WebsiteJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${DEFAULT_SITE_URL}/#organization`,
        name: SITE_NAME,
        url: DEFAULT_SITE_URL,
        description: SITE_DESCRIPTION,
        publishingPrinciples: `${DEFAULT_SITE_URL}/about`,
        logo: {
          "@type": "ImageObject",
          url: `${DEFAULT_SITE_URL}/icon`,
          width: 32,
          height: 32,
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "editorial",
          email: SUPER_ADMIN_EMAIL,
          url: `${DEFAULT_SITE_URL}/contact`,
        },
        knowsAbout: [
          "Technology",
          "Artificial Intelligence",
          "Travel Guides",
          "Business & Startups",
          "Product Buying Guides",
          "Lifestyle",
        ],
        areaServed: ["IN", "Global"],
      },
      {
        "@type": "WebSite",
        "@id": `${DEFAULT_SITE_URL}/#website`,
        url: DEFAULT_SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: ["en-US", "hi-IN"],
        publisher: {
          "@id": `${DEFAULT_SITE_URL}/#organization`,
        },
        potentialAction: [
          {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: `${DEFAULT_SITE_URL}/blog?q={search_term_string}`,
            },
            "query-input": "required name=search_term_string",
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

interface CollectionItem {
  name: string;
  url: string;
}

export function CollectionPageJsonLd({
  url,
  title,
  description,
  items,
}: {
  url: string;
  title: string;
  description: string;
  items: CollectionItem[];
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    url,
    name: title,
    description,
    isPartOf: {
      "@id": `${DEFAULT_SITE_URL}/#website`,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: item.url,
        name: item.name,
      })),
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function AboutPageJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${DEFAULT_SITE_URL}/about#webpage`,
    url: `${DEFAULT_SITE_URL}/about`,
    name: `About ${SITE_NAME} — Editorial Standards & Mission`,
    description:
      "Learn about Kartshart's editorial standards, mission, zero-clickbait policy, and AI-grounded research methodology.",
    isPartOf: { "@id": `${DEFAULT_SITE_URL}/#website` },
    mainEntity: { "@id": `${DEFAULT_SITE_URL}/#organization` },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function ContactPageJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${DEFAULT_SITE_URL}/contact#webpage`,
    url: `${DEFAULT_SITE_URL}/contact`,
    name: `Contact ${SITE_NAME} Editorial Desk`,
    description:
      "Get in touch with Kartshart for article pitches, partnerships, or editorial corrections.",
    isPartOf: { "@id": `${DEFAULT_SITE_URL}/#website` },
    mainEntity: { "@id": `${DEFAULT_SITE_URL}/#organization` },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
