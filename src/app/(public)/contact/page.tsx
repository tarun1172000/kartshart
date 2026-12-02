import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { DEFAULT_SITE_URL, SUPER_ADMIN_EMAIL } from "@/lib/constants";
import { ContactFormClient } from "@/components/public/ContactFormClient";
import { ContactPageJsonLd } from "@/components/public/JsonLd";

export const metadata: Metadata = {
  title: "Contact & Editorial Pitch",
  description:
    "Get in touch with Kartshart for article pitches, partnerships, contributor inquiries, or editorial corrections.",
  alternates: {
    canonical: `${DEFAULT_SITE_URL}/contact`,
  },
};

export default function ContactPage() {
  return (
    <>
      <ContactPageJsonLd />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
            <Mail className="w-3.5 h-3.5" />
            <span>Editorial Communications</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-black text-slate-900 dark:text-white">
            Get in Touch &amp; Pitch
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-base">
            Have an article idea, technical pitch, partnership inquiry, or editorial correction? Send us a message and our team will get back to you.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-8 bg-white dark:bg-[#10121a] p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <ContactFormClient />
          </div>

          <div className="md:col-span-4 space-y-6">
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white">
                Direct Contact
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                For urgent editorial inquiries, you can reach the platform administrator directly at:
              </p>
              <p className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                {SUPER_ADMIN_EMAIL}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                Contributing Writers
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Looking for publishing studio access? Request contributor access on our portal:
              </p>
              <Link
                href="/request-access"
                className="inline-block text-xs font-bold text-amber-700 dark:text-amber-400 underline underline-offset-4 pt-1"
              >
                Request Contributor Access &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
