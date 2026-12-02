import { MetadataRoute } from "next";
import { DEFAULT_SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    "/dashboard/",
    "/dashboard",
    "/login",
    "/request-access",
    "/api/",
  ];

  const aiCrawlers = [
    "Googlebot",
    "Google-Extended",
    "Bingbot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "GPTBot",
    "ClaudeBot",
    "Claude-Web",
    "anthropic-ai",
    "PerplexityBot",
    "Perplexity-User",
    "Applebot",
    "Applebot-Extended",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowed,
      },
      ...aiCrawlers.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: disallowed,
      })),
    ],
    sitemap: `${DEFAULT_SITE_URL}/sitemap.xml`,
    host: DEFAULT_SITE_URL,
  };
}
