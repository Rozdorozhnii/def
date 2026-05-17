import { Link } from "@/i18n/navigation";
import type { Note } from "@contracts/notes";

function extractContent(note: Note, locale: string) {
  return locale === "uk"
    ? note.original
    : (note.translations?.[locale] ?? note.translations?.en ?? note.original);
}

export function ArticleListRow({
  note,
  locale,
  num,
}: {
  note: Note;
  locale: string;
  num: number;
}) {
  const content = extractContent(note, locale);
  if (!content) return null;

  return (
    <Link
      href={`/notes/${note.slug}`}
      className="group flex gap-4 sm:gap-6 py-4 sm:py-5 border-b border-border dark:border-gray-800 hover:bg-surface dark:hover:bg-gray-800/50 transition -mx-4 sm:-mx-6 px-4 sm:px-6 text-inherit no-underline items-start"
    >
      <span className="font-mono text-sm text-gray-300 dark:text-gray-600 tabular-nums pt-0.5 shrink-0 w-6">
        {String(num).padStart(2, "0")}
      </span>
      <div className="flex-1 min-w-0">
        <h4 className="font-display font-semibold text-base leading-[1.3] tracking-tight mb-1 m-0 dark:text-gray-100 group-hover:text-accent transition duration-200">
          {content.title}
        </h4>
        {content.description && (
          <p className="text-sm text-gray-500 dark:text-gray-400 m-0 line-clamp-2 leading-relaxed">
            {content.description}
          </p>
        )}
        {note.publishedAt && (
          <p className="mt-2 text-xs text-gray-400 dark:text-gray-500 font-mono m-0">
            {new Date(note.publishedAt).toLocaleDateString(locale, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        )}
      </div>
      <div className="relative hidden sm:block w-24 h-16 rounded-lg shrink-0 overflow-hidden">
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
                "repeating-linear-gradient(135deg, var(--color-stripe) 0 10px, var(--color-surface) 10px 20px)",
            }}
          />
        )}
      </div>
    </Link>
  );
}