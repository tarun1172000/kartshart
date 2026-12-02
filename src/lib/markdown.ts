function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–");
}

function convertTableToMarkdown(tableHtml: string): string {
  const rows: string[][] = [];
  const rowMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];

  for (const rowHtml of rowMatches) {
    const cells: string[] = [];
    const cellMatches = rowHtml.match(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi) || [];
    for (const cellHtml of cellMatches) {
      const inner = cellHtml
        .replace(/^<(?:th|td)[^>]*>/i, "")
        .replace(/<\/(?:th|td)>$/i, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      cells.push(decodeHtmlEntities(inner).replace(/\|/g, "\\|"));
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }

  if (rows.length === 0) return "";

  const colCount = Math.max(...rows.map((r) => r.length));
  const normalizeRow = (r: string[]) =>
    `| ${Array.from({ length: colCount }, (_, i) => r[i] || "").join(" | ")} |`;

  const header = normalizeRow(rows[0]);
  const separator = `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`;
  const body = rows.slice(1).map(normalizeRow);

  return `\n${[header, separator, ...body].join("\n")}\n`;
}

export function htmlToCleanMarkdown(html: string): string {
  if (!html || typeof html !== "string") return "";

  let md = html;

  // Convert tables first before stripping block tags
  md = md.replace(/<table[\s\S]*?<\/table>/gi, (match) => convertTableToMarkdown(match));

  // Code blocks
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (_m, code) => {
    return `\n\`\`\`\n${decodeHtmlEntities(code.replace(/<[^>]+>/g, ""))}\n\`\`\`\n`;
  });

  // Headings
  md = md.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n");
  md = md.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n");
  md = md.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n");
  md = md.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, "\n#### $1\n");

  // Blockquotes
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, q) => {
    const cleaned = q.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return `\n> ${cleaned}\n`;
  });

  // Links
  md = md.replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, text) => {
    const cleanText = text.replace(/<[^>]+>/g, "").trim();
    return cleanText ? `[${cleanText}](${href})` : href;
  });

  // Inline formatting
  md = md.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**");
  md = md.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*");
  md = md.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");

  // Lists
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, item) => {
    const cleanItem = item.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return cleanItem ? `- ${cleanItem}\n` : "";
  });
  md = md.replace(/<\/?(ul|ol)[^>]*>/gi, "\n");

  // Paragraphs & breaks
  md = md.replace(/<br\s*\/?>/gi, "\n");
  md = md.replace(/<hr\s*\/?>/gi, "\n---\n");
  md = md.replace(/<\/p>/gi, "\n\n");
  md = md.replace(/<p[^>]*>/gi, "");

  // Strip remaining HTML tags
  md = md.replace(/<[^>]+>/g, "");

  // Decode entities & normalize whitespace
  md = decodeHtmlEntities(md)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return md;
}

export interface PostForMarkdown {
  title: string;
  slug: string;
  excerpt?: string;
  contentHtml?: string;
  contentText?: string;
  authorName?: string;
  categoryName?: string;
  tags?: string[];
  geoFocus?: string[];
  language?: string;
  publishedAt?: Date | string;
  updatedAt?: Date | string;
  keyTakeaways?: string[];
  faq?: { question: string; answer: string }[];
}

export function formatPostAsMarkdown(post: PostForMarkdown, baseUrl: string): string {
  const url = `${baseUrl}/blog/${post.slug}`;
  const published = post.publishedAt ? new Date(post.publishedAt).toISOString().split("T")[0] : "";
  const updated = post.updatedAt ? new Date(post.updatedAt).toISOString().split("T")[0] : "";
  const bodyMarkdown = post.contentHtml
    ? htmlToCleanMarkdown(post.contentHtml)
    : post.contentText || "";

  const lines: string[] = [
    `# ${post.title}`,
    "",
    `- **Canonical URL:** ${url}`,
    `- **Category:** ${post.categoryName || "Editorial"}`,
    `- **Author:** ${post.authorName || "Kartshart Editorial Desk"}`,
    ...(published ? [`- **Published:** ${published}`] : []),
    ...(updated ? [`- **Last Updated:** ${updated}`] : []),
    `- **Language:** ${post.language === "hi" ? "Hindi (hi-IN)" : "English (en-US)"}`,
    ...(post.geoFocus && post.geoFocus.length > 0
      ? [`- **Geographic Focus:** ${post.geoFocus.join(", ")}`]
      : []),
    ...(post.tags && post.tags.length > 0 ? [`- **Tags:** ${post.tags.join(", ")}`] : []),
    "",
  ];

  if (post.excerpt) {
    lines.push(`> **Summary:** ${post.excerpt}`, "");
  }

  if (post.keyTakeaways && post.keyTakeaways.length > 0) {
    lines.push("## Key Takeaways");
    for (const item of post.keyTakeaways) {
      if (item?.trim()) lines.push(`- ${item.trim()}`);
    }
    lines.push("");
  }

  if (bodyMarkdown) {
    lines.push(bodyMarkdown, "");
  }

  if (post.faq && post.faq.length > 0) {
    const validFaqs = post.faq.filter((f) => f.question && f.answer);
    if (validFaqs.length > 0) {
      lines.push("## Frequently Asked Questions", "");
      for (const f of validFaqs) {
        lines.push(`### ${f.question}`, f.answer, "");
      }
    }
  }

  return lines.join("\n").trim();
}
