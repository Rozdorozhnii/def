"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

interface Props {
  slug: string;
}

export function SharePromptBlock({ slug }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url = `${SITE_URL}/notes/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fails on insecure origins; silently ignore
    }
  }

  return (
    <div className="mt-12 border border-gray-200 dark:border-gray-700 rounded-xl p-6 bg-gray-50 dark:bg-gray-800/50">
      <h2 className="text-base font-semibold mb-2 dark:text-gray-100">
        Допоможіть поширити
      </h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Маєте знайомих за кордоном? Скопіюйте посилання іноземною та надішліть
        друзям — кожне поширення наближає нас до мети.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCopy}
          disabled={copied}
          aria-live="polite"
          className="inline-flex items-center gap-2 bg-[#0057B7] text-white text-sm px-5 py-2.5 rounded-lg hover:bg-[#004a9d] transition disabled:opacity-70"
        >
          <span aria-hidden>{copied ? "✓" : "📋"}</span>
          {copied ? "Скопійовано!" : "Скопіювати посилання іноземною"}
        </button>
        <Link
          href={`/notes/${slug}`}
          locale="en"
          className="inline-flex items-center gap-2 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 text-sm px-5 py-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
        >
          → Читати іноземною
        </Link>
      </div>
    </div>
  );
}
