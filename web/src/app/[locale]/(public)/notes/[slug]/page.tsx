import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import type { Metadata } from "next";

import type { Note } from "@contracts/notes";
import { getBaseUrl } from "@/shared/server/getBaseUrl";
import { routing } from "@/i18n/routing";
import { readTime } from "@/shared/readTime";
import { Link } from "@/i18n/navigation";
import { DonationBlock } from "@/components/DonationBlock";
import { SharePromptBlock } from "@/components/SharePromptBlock";
import { ArticleListRow } from "@/components/ArticleListRow";

const ogLocaleMap: Record<string, string> = {
  en: "en_US", uk: "uk_UA", de: "de_DE", fr: "fr_FR",
  pl: "pl_PL", nl: "nl_NL", es: "es_ES", it: "it_IT", pt: "pt_PT",
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  const baseUrl = await getBaseUrl();

  const response = await fetch(`${baseUrl}/api/notes/${slug}`, {
    next: { tags: ["notes"], revalidate: 3600 },
  });
  if (!response.ok) return {};

  const note: Note = await response.json();

  const translation =
    locale === "uk"
      ? note.original
      : (note.translations?.[locale] ?? note.translations?.en);

  const title = translation?.title ?? note.original.title;
  const description = translation?.description ?? note.original.description;

  // EN canonical — defaultLocale has no prefix with "as-needed"
  const canonicalUrl = `${SITE_URL}/notes/${slug}`;

  const ogLocale = ogLocaleMap[locale] ?? "en_US";
  // Only locales that actually have content for this note (uk = original, others = translations)
  const withContent = new Set<string>(["uk", ...Object.keys(note.translations ?? {})]);
  const alternateLocales = [...withContent]
    .filter((l) => l !== locale && (routing.locales as readonly string[]).includes(l))
    .map((l) => ogLocaleMap[l] ?? l);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "article",
      locale: ogLocale,
      alternateLocale: alternateLocales,
      ...(note.publishedAt ? { publishedTime: note.publishedAt } : {}),
      ...(note.coverImage ? { images: [{ url: note.coverImage }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(note.coverImage ? { images: [note.coverImage] } : {}),
    },
  };
}

export default async function NotePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = await getTranslations("NotePage");
  const baseUrl = await getBaseUrl();

  const [response, allNotesRes] = await Promise.all([
    fetch(`${baseUrl}/api/notes/${slug}`, {
      next: { tags: ["notes"], revalidate: 3600 },
    }),
    fetch(`${baseUrl}/api/notes`, {
      next: { tags: ["notes"], revalidate: 3600 },
    }),
  ]);

  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Failed to load note");

  const note: Note = await response.json();
  const allNotesRaw = allNotesRes.ok ? await allNotesRes.json() : null;
  const allNotes: Note[] = Array.isArray(allNotesRaw)
    ? allNotesRaw
    : (allNotesRaw?.data ?? []);

  const translation =
    locale === "uk"
      ? note.original
      : (note.translations?.[locale] ?? note.translations?.en);

  const related = allNotes
    .filter((n) => n._id !== note._id)
    .slice(0, 3);

  const pageUrl = `${baseUrl}/notes/${slug}`;
  const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;

  return (
    <main>
      {/* Breadcrumb */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5">
        <Link
          href="/"
          className="text-sm text-gray-400 hover:text-black dark:hover:text-white transition no-underline"
        >
          {t("backToArticles")}
        </Link>
      </div>

      {/* Reader */}
      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Eyebrow */}
        <p className="font-mono text-[11px] tracking-[0.12em] uppercase text-gray-400 mb-4 flex items-center gap-3">
          {note.publishedAt && (
            <span>
              {new Date(note.publishedAt).toLocaleDateString(locale, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
          )}
          {translation?.body && (
            <span>{t("readTime", { n: readTime(translation.body) })}</span>
          )}
        </p>

        {/* Title */}
        <h1
          className="font-display font-bold leading-[1.05] tracking-tight mb-4 text-balance dark:text-gray-100"
          style={{ fontSize: "clamp(32px, 1.6rem + 2.5vw, 52px)" }}
        >
          {translation?.title}
        </h1>

        {/* Dek */}
        {translation?.description && (
          <p className="text-[19px] text-gray-500 dark:text-gray-400 leading-relaxed mb-8 border-b border-border dark:border-gray-800 pb-8">
            {translation.description}
          </p>
        )}

        {/* Body */}
        <div
          className="prose prose-neutral dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: translation?.body ?? "" }}
        />
        <div data-article-end />

        {/* AI translation notice */}
        {locale !== "uk" &&
          translation &&
          "status" in translation &&
          translation.status === "ai_draft" && (
            <p className="mt-6 text-xs text-gray-400 italic border-l-2 border-gray-200 pl-3">
              {t("aiTranslated")}
            </p>
          )}

        {/* Donation / share blocks */}
        {locale === "uk" ? (
          <SharePromptBlock slug={slug} />
        ) : (
          <Suspense fallback={null}>
            <DonationBlock />
          </Suspense>
        )}

        {/* Share */}
        <div className="mt-10 pt-10 border-t border-border dark:border-gray-800 flex items-center gap-3">
          <span className="text-sm text-gray-500 dark:text-gray-400">{t("shareLabel")}</span>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs text-white bg-[#1877F2] hover:bg-[#166fe5] transition px-3 py-1.5 rounded-md no-underline"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
            </svg>
            {t("shareFacebook")}
          </a>
        </div>
      </article>

      {/* Related articles */}
      {related.length > 0 && (
        <section className="border-t border-border dark:border-gray-800 mt-4">
          <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
            <div className="flex items-baseline gap-3 pb-3 border-b border-border dark:border-gray-800 mb-5">
              <span className="font-mono text-[11px] tracking-widest text-accent">
                +
              </span>
              <h2 className="font-display font-semibold text-2xl tracking-tight flex-1 m-0 dark:text-gray-100">
                {t("readMore")}
              </h2>
              <span className="font-mono text-[11px] tracking-wider uppercase text-gray-400 dark:text-gray-500">
                {t("relatedSubtitle")}
              </span>
            </div>
            <div>
              {related.map((n, i) => (
                <ArticleListRow
                  key={n._id}
                  note={n}
                  locale={locale}
                  num={i + 1}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
