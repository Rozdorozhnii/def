import { getTranslations, getLocale } from "next-intl/server";

import { getBaseUrl } from "@/shared/server/getBaseUrl";
import type { Note } from "@contracts/notes";
import { ArticleHero } from "@/components/ArticleHero";
import { ArticleCarousel } from "@/components/ArticleCarousel";
import { ArticleListRow } from "@/components/ArticleListRow";

function SectionBar({
  num,
  label,
  meta,
}: {
  num: string;
  label: string;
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

  const response = await fetch(`${baseUrl}/api/notes`, {
    next: { tags: ["notes"], revalidate: 3600 },
  });

  const notes: Note[] = response.ok ? await response.json() : [];

  const [heroNote, ...rest] = notes;
  const carouselNotes = rest.length >= 4 ? rest.slice(0, 6) : [];
  const listNotes = rest.length >= 4 ? rest.slice(6) : rest;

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
      {listNotes.length > 0 && (
        <section className="mb-10 sm:mb-16">
          <SectionBar
            num="03"
            label={t("listSectionLabel")}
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
        </section>
      )}

      {notes.length === 0 && (
        <p className="text-gray-400 text-sm py-8">{t("noArticles")}</p>
      )}
    </main>
  );
}