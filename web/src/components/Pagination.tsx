"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";

function getPages(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "…")[] = [1];
  const left = Math.max(2, page - 1);
  const right = Math.min(totalPages - 1, page + 1);
  if (left > 2) pages.push("…");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < totalPages - 1) pages.push("…");
  pages.push(totalPages);
  return pages;
}

const PAGE_SIZES = [10, 20, 50];

export function Pagination({
  page,
  totalPages,
  limit,
}: {
  page: number;
  totalPages: number;
  limit: number;
}) {
  const t = useTranslations("Notes");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function buildUrl(p: number, l: number) {
    const sp = new URLSearchParams(searchParams.toString());
    sp.set("page", String(p));
    sp.set("limit", String(l));
    return `${pathname}?${sp.toString()}`;
  }

  function goTo(p: number) {
    router.push(buildUrl(p, limit));
  }

  function changeLimit(newLimit: number) {
    router.push(buildUrl(1, newLimit));
  }

  const pages = getPages(page, totalPages);

  return (
    <div className="flex flex-wrap items-center gap-3 py-6 border-t border-border dark:border-gray-800 text-sm">
      {/* Per-page */}
      <div className="flex items-center gap-2">
        <span className="text-gray-500 dark:text-gray-400">{t("perPage")}</span>
        <select
          value={limit}
          onChange={(e) => changeLimit(Number(e.target.value))}
          className="border border-border dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-200"
        >
          {PAGE_SIZES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      {totalPages > 1 && (
        <>
          <div className="flex-1" />

          {/* Page buttons */}
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => goTo(page - 1)}
              aria-label={t("prevPage")}
              className="px-3 py-1.5 rounded border border-border dark:border-gray-700 disabled:opacity-40 hover:bg-surface dark:hover:bg-gray-800 transition"
            >
              ←
            </button>

            {pages.map((p, i) =>
              p === "…" ? (
                <span
                  key={`ell-${i}`}
                  className="px-2 text-gray-400 select-none"
                >
                  …
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => goTo(p as number)}
                  aria-current={p === page ? "page" : undefined}
                  className={`px-3 py-1.5 rounded border transition ${
                    p === page
                      ? "bg-accent text-white border-accent font-semibold"
                      : "border-border dark:border-gray-700 hover:bg-surface dark:hover:bg-gray-800 dark:text-gray-200"
                  }`}
                >
                  {p}
                </button>
              ),
            )}

            <button
              disabled={page >= totalPages}
              onClick={() => goTo(page + 1)}
              aria-label={t("nextPage")}
              className="px-3 py-1.5 rounded border border-border dark:border-gray-700 disabled:opacity-40 hover:bg-surface dark:hover:bg-gray-800 transition"
            >
              →
            </button>
          </div>

          {/* Manual go-to */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.namedItem(
                "p",
              ) as HTMLInputElement;
              const val = Number(input.value);
              if (val >= 1 && val <= totalPages) goTo(val);
              input.value = "";
            }}
            className="flex items-center gap-2"
          >
            <span className="text-gray-500 dark:text-gray-400 hidden sm:inline">
              {t("goToPage")}
            </span>
            <input
              name="p"
              type="number"
              min={1}
              max={totalPages}
              placeholder="…"
              className="w-14 border border-border dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-200 text-center"
            />
          </form>
        </>
      )}
    </div>
  );
}
