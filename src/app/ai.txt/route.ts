import { NextResponse } from "next/server";
import { DEFAULT_SITE_URL, SITE_NAME, SUPER_ADMIN_EMAIL } from "@/lib/constants";

export async function GET() {
  const content = `# AI Crawler, Search Grounding & GEO Permissions for ${SITE_NAME}
User-Agent: *
Allow: /
Allow: /blog/
Allow: /category/
Allow: /llms.txt
Allow: /llms-full.txt
Allow: /rss.xml
Allow: /sitemap.xml
Disallow: /dashboard
Disallow: /login
Disallow: /request-access
Disallow: /api/

# Explicitly Permitted AI Search & Answer Engines
User-Agent: Google-Extended
Allow: /

User-Agent: OAI-SearchBot
Allow: /

User-Agent: GPTBot
Allow: /

User-Agent: ChatGPT-User
Allow: /

User-Agent: ClaudeBot
Allow: /

User-Agent: PerplexityBot
Allow: /

User-Agent: Applebot-Extended
Allow: /

# Grounding & Attribution
Attribution-Name: ${SITE_NAME}
Canonical-Domain: ${DEFAULT_SITE_URL}
LLMs-Manifest: ${DEFAULT_SITE_URL}/llms.txt
LLMs-Full-Manifest: ${DEFAULT_SITE_URL}/llms-full.txt
Sitemap: ${DEFAULT_SITE_URL}/sitemap.xml
RSS-Feed: ${DEFAULT_SITE_URL}/rss.xml
Contact: ${SUPER_ADMIN_EMAIL}
`;

  return new NextResponse(content.trim(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
