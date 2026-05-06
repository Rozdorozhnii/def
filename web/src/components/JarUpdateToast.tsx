"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { DailyStats } from "@contracts/jars";

const STORAGE_KEY = "lastDonationToastAt";

export function JarUpdateToast({
  triggerDelayMs = 240_000,
  cooldownMs = 600_000,
}: {
  triggerDelayMs?: number;
  cooldownMs?: number;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggered = useRef(false);
  const pathname = usePathname();

  function dismiss() {
    setMessage(null);
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
  }

  async function trigger() {
    if (triggered.current) return;
    triggered.current = true;

    try {
      const res = await fetch("/api/jars/daily-stats", { cache: "no-store" });
      if (!res.ok) return;
      const stats: DailyStats = await res.json();
      if (stats.totalUah <= 0) return;

      const formatted = new Intl.NumberFormat("uk-UA").format(stats.totalUah);
      setMessage(`За останню добу задоначено ${formatted} грн`);
      sessionStorage.setItem(STORAGE_KEY, String(Date.now()));

      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = setTimeout(() => setMessage(null), 8000);
    } catch {
      // network error — skip
    }
  }

  // Time-based fallback: fires once after triggerDelayMs, doesn't reset on navigation
  useEffect(() => {
    const last = Number(sessionStorage.getItem(STORAGE_KEY) ?? "0");
    if (Date.now() - last < cooldownMs) return;

    const timer = setTimeout(() => void trigger(), triggerDelayMs);
    return () => {
      clearTimeout(timer);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerDelayMs, cooldownMs]);

  // Scroll-to-end trigger: re-attaches on every navigation so new sentinels are picked up
  useEffect(() => {
    triggered.current = false;

    const sentinel = document.querySelector("[data-article-end]");
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        const last = Number(sessionStorage.getItem(STORAGE_KEY) ?? "0");
        if (Date.now() - last < cooldownMs) return;
        void trigger();
      },
      { threshold: 0.5 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!message) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 bg-black text-white text-sm px-4 py-3 rounded-xl shadow-lg animate-fade-in max-w-xs">
      <span>{message}</span>
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="text-white/60 hover:text-white transition text-base leading-none shrink-0"
      >
        ×
      </button>
    </div>
  );
}
