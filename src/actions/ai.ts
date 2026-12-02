"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getZodErrorMessage } from "@/lib/utils";

const GenerateBlogInputSchema = z.object({
  prompt: z.string().min(3, "Please enter a blog topic (at least 3 characters)").max(500),
  language: z.enum(["en", "hi"]).default("en"),
  categories: z.array(z.string()).default([]),
});

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-flash-latest"] as const;

const BLOG_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    slug: { type: "STRING" },
    excerpt: { type: "STRING" },
    contentHtml: { type: "STRING" },
    coverImageAlt: { type: "STRING" },
    category: { type: "STRING" },
    tags: { type: "ARRAY", items: { type: "STRING" } },
    keyTakeaways: { type: "ARRAY", items: { type: "STRING" } },
    faq: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          answer: { type: "STRING" },
        },
        required: ["question", "answer"],
      },
    },
    seoTitle: { type: "STRING" },
    seoDescription: { type: "STRING" },
    geoFocus: { type: "ARRAY", items: { type: "STRING" } },
    language: { type: "STRING" },
  },
  required: [
    "title",
    "slug",
    "excerpt",
    "contentHtml",
    "coverImageAlt",
    "category",
    "tags",
    "keyTakeaways",
    "faq",
    "seoTitle",
    "seoDescription",
    "geoFocus",
    "language",
  ],
};

function safeParseGeminiJson(rawText: string) {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*\n?/, "")
      .replace(/\n?```\s*$/, "")
      .trim();
  }

  // Extract outermost JSON object if surrounded by extra text
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Repair common issues: trailing commas or raw control chars inside strings
    const repaired = cleaned
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/[\u0000-\u0019]+/g, " ");
    return JSON.parse(repaired);
  }
}

async function callGeminiModel(model: string, apiKey: string, promptText: string) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    return await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: BLOG_RESPONSE_SCHEMA,
          temperature: 0.7,
          maxOutputTokens: 8192,
        },
      }),
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function generateBlogWithGeminiAction(rawInput: unknown) {
  try {
    await requireUser();

    const parsed = GenerateBlogInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: getZodErrorMessage(parsed.error) };
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return {
        success: false,
        error: "GEMINI_API_KEY is not configured in environment variables (.env.local).",
      };
    }

    const { prompt: topic, language, categories } = parsed.data;
    const categoryList = categories.length > 0 ? categories.join(", ") : "Technology, Business, Guides";
    const langInstruction =
      language === "hi"
        ? "Write the entire article, title, excerpt, keyTakeaways, seoTitle, seoDescription, and faq in natural, fluent Hindi (Devanagari script), keeping common tech/product terms clear."
        : "Write in crisp, authoritative, human-like editorial English (avoid generic AI clichés like 'In today\\'s fast-paced world' or 'delve into').";

    // Fixed master editorial prompt optimized for single-shot Gemini Free Tier (SEO + AIO + AI Overviews + GEO)
    const systemPrompt = `You are the Senior Editor at Kartshart.com. The user will give you ONLY a topic. Your job is to produce a complete, publication-ready, high-ranking blog post engineered for Google Search (SEO), Google AI Overviews (AIO/AEO), and Generative Engine Optimization (GEO — ChatGPT, Perplexity, Claude citations).

Topic: "${topic}"
${langInstruction}
Available categories: [${categoryList}]. Choose the single best-matching category name.

Editorial, AIO & GEO Rules:
1. Length & Depth: Write 900–1300 words of fact-dense, practical, genuinely helpful content (zero robotic fluff).
2. Structure (contentHtml):
   - Start with a crisp 40–60 word direct-answer summary paragraph that AI Overviews and LLMs can quote verbatim.
   - Use 4–6 clear, natural search-question or descriptive <h2> sections (e.g., "What is...", "Top Picks...", "How to Choose..."), each opening with a 1–2 sentence factual direct answer before elaborating.
   - Include concrete numbers, specs, prices (e.g., INR for India topics), dates, and scannable bullet lists (<ul><li><strong>Point:</strong> explanation</li></ul>).
   - Include at least one clean HTML comparison/summary <table> (<thead><tr><th>...</th></tr></thead><tbody>...</tbody></table>) when comparing products, options, specs, or steps, and one insightful <blockquote>.
   - End with a crisp "Final Verdict / Conclusion" <h2> section.
   - Use ONLY semantic HTML (<p>, <h2>, <h3>, <ul>, <ol>, <li>, <table>, <thead>, <tbody>, <tr>, <th>, <td>, <strong>, <em>, <blockquote>). Do NOT include <h1> or wrapper <div>.
3. SEO, AEO & GEO Metadata:
   - Compelling SEO title (50–60 chars).
   - Clean lowercase hyphenated slug.
   - Excerpt (140–175 chars) summarizing the key factual value.
   - 4–5 citation-ready Key Takeaways.
   - 4–5 real user-intent FAQs with concise, self-contained answers.
   - 5–6 relevant tags and accurate geoFocus (e.g. ["India"] for India-specific topics, or ["India", "Global"]).

Return ONLY valid JSON with these exact keys:
{
  "title": "SEO Title",
  "slug": "url-slug",
  "excerpt": "Executive summary (140-175 chars)",
  "contentHtml": "Full semantic HTML article body",
  "coverImageAlt": "Descriptive alt text for cover image",
  "category": "Exact category name from available list",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "keyTakeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3", "Takeaway 4"],
  "faq": [
    { "question": "Question 1?", "answer": "Direct helpful answer 1." },
    { "question": "Question 2?", "answer": "Direct helpful answer 2." },
    { "question": "Question 3?", "answer": "Direct helpful answer 3." },
    { "question": "Question 4?", "answer": "Direct helpful answer 4." }
  ],
  "seoTitle": "SEO Meta Title | Kartshart",
  "seoDescription": "SEO Meta Description (<= 160 chars)",
  "geoFocus": ["India"],
  "language": "${language}"
}`;

    let response: Response | null = null;
    let lastStatus = 500;

    for (const model of GEMINI_MODELS) {
      try {
        const res = await callGeminiModel(model, apiKey, systemPrompt);
        if (res.ok) {
          response = res;
          break;
        }
        lastStatus = res.status;
        // Only fall back to next model on transient server overload (503/500/504)
        if (res.status !== 503 && res.status !== 500 && res.status !== 504) {
          response = res;
          break;
        }
        console.warn(`Gemini model ${model} returned ${res.status}, trying fallback...`);
      } catch (fetchErr) {
        console.warn(`Gemini model ${model} failed/timed out, trying fallback...`, fetchErr);
      }
    }

    if (!response) {
      return {
        success: false,
        error: `Gemini server abhi busy hai (${lastStatus}). Kripya 10–20 seconds baad dobara try karein.`,
      };
    }

    if (!response.ok) {
      if (response.status === 429) {
        return {
          success: false,
          error:
            "Gemini free-tier rate limit reached (429). Please wait 30–60 seconds and try again.",
        };
      }
      if (response.status === 503) {
        return {
          success: false,
          error:
            "Gemini server abhi high demand par hai (503). Kripya 10–20 seconds baad dobara try karein.",
        };
      }
      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error:
            "Gemini API key is invalid, expired, or unauthorized. Please check GEMINI_API_KEY.",
        };
      }
      const errText = await response.text().catch(() => "");
      console.error("Gemini API error:", response.status, errText);
      return {
        success: false,
        error: `Gemini API failed (${response.status}). Please try again.`,
      };
    }

    const result = await response.json();
    const rawText: string | undefined =
      result?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return {
        success: false,
        error: "Gemini returned an empty response. Please try refining your prompt.",
      };
    }

    // Validate and safely parse JSON before returning to editor
    const parsedJson = safeParseGeminiJson(rawText);

    return {
      success: true,
      jsonString: JSON.stringify(parsedJson, null, 2),
    };
  } catch (err: unknown) {
    console.error("generateBlogWithGeminiAction error:", err);
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to generate blog with Gemini. Please try again.",
    };
  }
}
