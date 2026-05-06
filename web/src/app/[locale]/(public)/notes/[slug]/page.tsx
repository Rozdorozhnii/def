import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";

import type { Note } from "@contracts/notes";
import { getBaseUrl } from "@/shared/server/getBaseUrl";
import { Link } from "@/i18n/navigation";
import { DonationBlock } from "@/components/DonationBlock";
import { SharePromptBlock } from "@/components/SharePromptBlock";

export default async function NotePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = await getTranslations("NotePage");
  const baseUrl = await getBaseUrl();

  const response = await fetch(`${baseUrl}/api/notes/${slug}`, {
    next: { tags: ["notes"], revalidate: 3600 },
  });

  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Failed to load note");

  const note: Note = await response.json();
  const translation =
    locale === "uk"
      ? note.original
      : (note.translations?.[locale] ?? note.translations?.en);

  const pageUrl = `${baseUrl}/notes/${slug}`;
  const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-black transition mb-8"
      >
        {t("backToArticles")}
      </Link>

      <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-4">
        {translation?.title}
      </h1>

      {translation?.description && (
        <p className="text-lg text-gray-500 mb-6 leading-relaxed">
          {translation.description}
        </p>
      )}

      {note.publishedAt && (
        <p className="text-xs text-gray-400 mb-10 pb-10 border-b border-[#dfdbd8]">
          {new Date(note.publishedAt).toLocaleDateString(locale, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      )}

      <div
        className="prose prose-neutral max-w-none"
        dangerouslySetInnerHTML={{ __html: translation?.body ?? "" }}
      />
      <div data-article-end />

      {locale !== "uk" && translation && "status" in translation && translation.status === "ai_draft" && (
        <p className="mt-6 text-xs text-gray-400 italic border-l-2 border-gray-200 pl-3">
          {t("aiTranslated")}
        </p>
      )}

      {locale === "uk" ? (
        <SharePromptBlock slug={slug} />
      ) : (
        <Suspense fallback={null}>
          <DonationBlock />
        </Suspense>
      )}

      <div className="mt-10 pt-10 flex items-center gap-3">
        <span className="text-sm text-gray-500">{t("shareLabel")}</span>
        <a
          href={shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs text-white bg-[#1877F2] hover:bg-[#166fe5] transition px-3 py-1.5 rounded-md"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
          </svg>
          {t("shareFacebook")}
        </a>
      </div>
    </main>
  );
}
