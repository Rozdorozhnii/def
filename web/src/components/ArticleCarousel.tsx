"use client";

import { useState, useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export type CarouselItem = {
  slug: string;
  title: string;
  description?: string;
  publishedAt: string | null;
  coverImage?: string | null;
};

export function ArticleCarousel({
  items,
  locale,
}: {
  items: CarouselItem[];
  locale: string;
}) {
  const t = useTranslations("Home");
  const n = items.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasScrollEnd = useRef(false);
  const [idx, setIdx] = useState(0);

  // Infinite loop: [clone of last, ...real items, clone of first]
  const slides = n > 1 ? [items[n - 1], ...items, items[0]] : items;
  const OFFSET = n > 1 ? 1 : 0;

  const getSlideWidth = () =>
    (trackRef.current?.firstElementChild as HTMLElement)?.offsetWidth ?? 0;

  const scrollToSlide = (pos: number, animated: boolean) => {
    const sw = getSlideWidth();
    if (!sw) return;
    trackRef.current?.scrollTo({ left: pos * sw, behavior: animated ? "smooth" : "instant" });
  };

  // Jump from clone to real counterpart after swipe settles
  const jumpIfOnClone = () => {
    const sw = getSlideWidth();
    if (!sw || n <= 1) return;
    const pos = Math.round((trackRef.current?.scrollLeft ?? 0) / sw);
    if (pos === 0) {
      scrollToSlide(n, false);
      setIdx(n - 1);
    } else if (pos === n + 1) {
      scrollToSlide(1, false);
      setIdx(0);
    }
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track || n <= 1) return;

    // Start on first real slide (skip leading clone)
    scrollToSlide(OFFSET, false);

    // Use scrollend if available, debounce as fallback
    if ("onscrollend" in track) {
      hasScrollEnd.current = true;
      track.addEventListener("scrollend", jumpIfOnClone);
      return () => track.removeEventListener("scrollend", jumpIfOnClone);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (next: number) => {
    const real = ((next % n) + n) % n;
    setIdx(real);
    scrollToSlide(real + OFFSET, true);
  };

  const onScroll = () => {
    const sw = getSlideWidth();
    if (!sw || n <= 1) return;
    const pos = Math.round((trackRef.current?.scrollLeft ?? 0) / sw);
    setIdx(Math.min(Math.max(pos - OFFSET, 0), n - 1));

    // Debounce fallback for browsers without scrollend
    if (!hasScrollEnd.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(jumpIfOnClone, 150);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-gray-400 dark:text-gray-500">
          {t("carouselEyebrow")}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => goTo(idx - 1)}
            aria-label={t("prevSlide")}
            className="w-9 h-9 rounded-full border border-border dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-surface dark:hover:bg-gray-700 transition"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={() => goTo(idx + 1)}
            aria-label={t("nextSlide")}
            className="w-9 h-9 rounded-full border border-border dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-surface dark:hover:bg-gray-700 transition"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex overflow-x-auto gap-4 pb-2"
        style={{ scrollbarWidth: "none", scrollSnapType: "x mandatory" }}
      >
        {slides.map((item, i) => (
          <div
            key={`${item.slug}-${i}`}
            className="shrink-0 w-full sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]"
            style={{ scrollSnapAlign: "start" }}
          >
            <Link
              href={`/notes/${item.slug}`}
              className="group flex flex-col bg-white dark:bg-gray-900 border border-border dark:border-gray-700 rounded-xl overflow-hidden text-inherit no-underline hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-black/40 hover:border-gray-300 dark:hover:border-gray-600 transition duration-200 h-full"
            >
              <div className="relative h-45 shrink-0">
                {item.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      background:
                        "repeating-linear-gradient(135deg, var(--color-stripe) 0 12px, var(--color-surface) 12px 24px)",
                    }}
                  >
                    <span className="bg-white dark:bg-gray-900 border border-border dark:border-gray-700 px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase text-gray-400">
                      {t("coverPlaceholder")}
                    </span>
                  </div>
                )}
              </div>
              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-display font-semibold text-lg leading-[1.2] tracking-tight mb-2 text-balance m-0 dark:text-gray-100 group-hover:text-accent transition duration-200">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-auto m-0 line-clamp-2">
                    {item.description}
                  </p>
                )}
                {item.publishedAt && (
                  <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 font-mono m-0">
                    {new Date(item.publishedAt).toLocaleDateString(locale, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>
            </Link>
          </div>
        ))}
      </div>

      {n > 1 && (
        <div className="flex justify-center gap-2 mt-1">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={t("slideLabel", { n: i + 1 })}
              className={`w-2 h-2 rounded-full transition duration-200 ${
                i === idx
                  ? "bg-[#171717] dark:bg-gray-100"
                  : "bg-border dark:bg-gray-700"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
