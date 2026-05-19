import { getTranslations, getLocale } from "next-intl/server";
import type { Metadata } from "next";

import { getBaseUrl } from "@/shared/server/getBaseUrl";
import type { Note } from "@contracts/notes";
import { ArticleListRow } from "@/components/ArticleListRow";
import { Pagination } from "@/components/Pagination";

export const dynamic = "force-dynamic";

const VALID_LIMITS = [10, 20, 50] as const;
type ValidLimit = (typeof VALID_LIMITS)[number];

function parseLimit(raw: string | undefined): ValidLimit {
  const n = parseInt(raw ?? "20", 10);
  return (VALID_LIMITS as readonly number[]).includes(n)
    ? (n as ValidLimit)
    : 20;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Notes");
  return { title: t("title") };
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; limit?: string }>;
}) {
  const { page: pageStr, limit: limitStr } = await searchParams;
  const limit = parseLimit(limitStr);
  const page = Math.max(1, parseInt(pageStr ?? "1", 10) || 1);

  const [t, locale, baseUrl] = await Promise.all([
    getTranslations("Notes"),
    getLocale(),
    getBaseUrl(),
  ]);

  const response = await fetch(
    `${baseUrl}/api/notes?page=${page}&limit=${limit}`,
    { next: { tags: ["notes"], revalidate: 3600 } },
  );

  const raw = response.ok ? await response.json() : null;
  const notes: Note[] = Array.isArray(raw) ? raw : (raw?.data ?? []);
  const total: number = Array.isArray(raw) ? raw.length : (raw?.total ?? 0);

  const totalPages = Math.ceil(total / limit);
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <main className="max-w-330 mx-auto px-4 sm:px-8">
      {/* Page header */}
      <section className="py-8 sm:py-12 border-b border-border dark:border-gray-800 mb-10">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase text-accent mb-4">
          <span className="block w-6 h-px bg-accent" />
          {t("eyebrow")}
        </span>
        <h1
          className="font-display font-bold leading-none tracking-tighter mb-4 text-balance max-w-[16ch] dark:text-gray-100"
          style={{ fontSize: "clamp(32px, 1.6rem + 2.5vw, 64px)" }}
        >
          {t("title")}
        </h1>
        <p className="text-[17px] text-gray-500 dark:text-gray-400 max-w-[56ch] leading-relaxed m-0">
          {t("subtitle")}
        </p>
      </section>

      {notes.length === 0 ? (
        <p className="text-gray-400 text-sm py-8">{t("empty")}</p>
      ) : (
        <section>
          {/* Count */}
          {total > 0 && (
            <p className="font-mono text-[11px] tracking-wider uppercase text-gray-400 dark:text-gray-500 mb-4">
              {t("showing", { from, to, total })}
            </p>
          )}

          {/* List */}
          <div>
            {notes.map((note, i) => (
              <ArticleListRow
                key={note._id}
                note={note}
                locale={locale}
                num={(page - 1) * limit + i + 1}
              />
            ))}
          </div>

          {/* Pagination */}
          <Pagination page={page} totalPages={totalPages} limit={limit} />
        </section>
      )}
    </main>
  );
}
