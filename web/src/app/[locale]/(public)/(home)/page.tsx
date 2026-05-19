import type { ReactNode } from "react";
import { getTranslations, getLocale } from "next-intl/server";

import { getBaseUrl } from "@/shared/server/getBaseUrl";
import type { Note } from "@contracts/notes";
import { Link } from "@/i18n/navigation";
import { ArticleHero } from "@/components/ArticleHero";
import { ArticleCarousel } from "@/components/ArticleCarousel";
import { ArticleListRow } from "@/components/ArticleListRow";

function SectionBar({
  num,
  label,
  meta,
}: {
  num: string;
  label: ReactNode;
  meta?: string;
}) {
  return (
    <div className="flex items-baseline gap-3 pb-3 border-b border-border dark:border-gray-800 mb-5">
      <span className="font-mono text-[11px] tracking-widest text-accent">
        {num}
      </span>
      <h2 className="font-display font-semibold text-2xl tracking-tight flex-1 m-0 dark:text-gray-100">
        {label}
      </h2>
      {meta && (
        <span className="font-mono text-[11px] tracking-wider uppercase text-gray-400 dark:text-gray-500">
          {meta}
        </span>
      )}
    </div>
  );
}

export default async function Home() {
  const t = await getTranslations("Home");
  const locale = await getLocale();
  const baseUrl = await getBaseUrl();

  const response = await fetch(`${baseUrl}/api/notes?limit=12`, {
    next: { tags: ["notes"], revalidate: 3600 },
  });

  const raw = response.ok ? await response.json() : null;
  const notes: Note[] = Array.isArray(raw) ? raw : (raw?.data ?? []);
  const total: number = Array.isArray(raw) ? raw.length : (raw?.total ?? 0);

  const [heroNote, ...rest] = notes;
  const carouselNotes = rest.length >= 4 ? rest.slice(0, 6) : [];
  const listNotes = (rest.length >= 4 ? rest.slice(6) : rest).slice(0, 5);

  const carouselItems = carouselNotes.map((note) => {
    const content =
      locale === "uk"
        ? note.original
        : (note.translations?.[locale] ??
          note.translations?.en ??
          note.original);
    return {
      slug: note.slug,
      title: content?.title ?? note.slug,
      description: content?.description,
      publishedAt: note.publishedAt,
      coverImage: note.coverImage,
    };
  });

  return (
    <main className="max-w-330 mx-auto px-4 sm:px-8">
      {/* Page intro */}
      <section className="py-8 sm:py-12 border-b border-border dark:border-gray-800 mb-10 sm:mb-16">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase text-accent mb-4">
          <span className="block w-6 h-px bg-accent" />
          {t("eyebrow")}
        </span>
        <h1
          className="font-display font-bold leading-none tracking-tighter mb-4 text-balance max-w-[16ch] dark:text-gray-100"
          style={{ fontSize: "clamp(36px, 1.8rem + 3.5vw, 84px)" }}
        >
          {t("title")}
        </h1>
        <p className="text-[17px] text-gray-500 dark:text-gray-400 max-w-[56ch] leading-relaxed m-0">
          {t("subtitle")}
        </p>
      </section>

      {/* Hero — featured article */}
      {heroNote && (
        <section className="mb-10 sm:mb-16">
          <SectionBar num="01" label={t("heroSectionLabel")} />
          <ArticleHero note={heroNote} locale={locale} />
        </section>
      )}

      {/* Carousel */}
      {carouselItems.length > 0 && (
        <section className="mb-10 sm:mb-16">
          <SectionBar
            num="02"
            label={t("carouselSectionLabel")}
            meta={t("carouselMeta", { count: carouselItems.length })}
          />
          <ArticleCarousel items={carouselItems} locale={locale} />
        </section>
      )}

      {/* List */}
      {notes.length === 0 ? (
        <p className="text-gray-400 text-sm py-8">{t("noArticles")}</p>
      ) : listNotes.length > 0 ? (
        <section className="mb-10 sm:mb-16">
          <SectionBar
            num="03"
            label={
              <Link
                href="/notes"
                className="hover:text-accent transition duration-200"
              >
                {t("listSectionLabel")}
              </Link>
            }
            meta={t("listMeta", { count: listNotes.length })}
          />
          <div>
            {listNotes.map((note, i) => (
              <ArticleListRow
                key={note._id}
                note={note}
                locale={locale}
                num={i + 1}
              />
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between">
            {total > notes.length ? (
              <span className="text-sm text-gray-400 dark:text-gray-500 font-mono">
                {t("moreArticles", { count: total - notes.length })}
              </span>
            ) : (
              <span />
            )}
            <Link
              href="/notes"
              className="text-sm font-mono text-accent hover:underline"
            >
              {t("viewAll")}
            </Link>
          </div>
        </section>
      ) : (
        <p className="text-sm text-gray-400 dark:text-gray-500 font-mono py-6 border-t border-border dark:border-gray-800">
          {t("noMoreArticles")}
        </p>
      )}
    </main>
  );
}