import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Note } from "@contracts/notes";

function extractContent(note: Note, locale: string) {
  return locale === "uk"
    ? note.original
    : (note.translations?.[locale] ?? note.translations?.en ?? note.original);
}

export function ArticleHero({ note, locale }: { note: Note; locale: string }) {
  const t = useTranslations("Home");
  const content = extractContent(note, locale);
  if (!content) return null;

  return (
    <Link
      href={`/notes/${note.slug}`}
      className="group grid grid-cols-1 md:grid-cols-[1.1fr_1fr] bg-white dark:bg-gray-900 border border-border dark:border-gray-700 rounded-xl overflow-hidden text-inherit no-underline transition duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:hover:shadow-black/40"
    >
      <div className="relative min-h-55 md:min-h-105">
        {note.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={note.coverImage}
            alt={content.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                "repeating-linear-gradient(135deg, var(--color-stripe) 0 16px, var(--color-surface) 16px 32px)",
            }}
          />
        )}
      </div>
      <div className="p-6 md:p-10 flex flex-col justify-center">
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <span className="inline-flex h-5.5 items-center px-2 rounded-full font-mono text-[11px] tracking-[0.04em] uppercase bg-[#fff0e9] text-[#c73d00] dark:bg-[#3d1500] dark:text-[#ff7b4f]">
            {t("featuredBadge")}
          </span>
        </div>
        <h2
          className="font-display font-bold leading-[1.05] tracking-tight mb-4 text-balance m-0 dark:text-gray-100 group-hover:text-accent transition duration-200"
          style={{ fontSize: "clamp(28px, 1.3rem + 2.4vw, 48px)" }}
        >
          {content.title}
        </h2>
        {content.description && (
          <p className="text-[17px] text-gray-500 dark:text-gray-400 leading-relaxed max-w-[56ch] m-0 line-clamp-3">
            {content.description}
          </p>
        )}
        {note.publishedAt && (
          <p className="mt-6 text-xs text-gray-400 dark:text-gray-500 font-mono m-0">
            {new Date(note.publishedAt).toLocaleDateString(locale, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        )}
      </div>
    </Link>
  );
}
