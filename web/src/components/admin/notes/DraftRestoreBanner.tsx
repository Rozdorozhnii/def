"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { Modal } from "@/components/ui/Modal";

interface Props {
  savedAt: number;
  onRestore: () => void;
  onDiscard: () => void;
}

export function DraftRestoreBanner({ savedAt, onRestore, onDiscard }: Props) {
  const t = useTranslations("DraftBanner");
  const format = useFormatter();
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Locale-aware "X minutes ago" — next-intl uses Intl.RelativeTimeFormat under the hood.
  // `now` is passed explicitly to avoid the next-intl ENVIRONMENT_FALLBACK warning
  // (the banner is client-only and the value never enters SSR, so a fresh Date is fine).
  const time = format.relativeTime(new Date(savedAt), new Date());

  function confirmDiscard() {
    setConfirmOpen(false);
    onDiscard();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded border border-amber-300 bg-amber-50 text-sm">
        <span className="text-amber-900">{t("found", { time })}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRestore}
            className="px-3 py-1.5 rounded border border-amber-700 text-amber-900 hover:bg-amber-100"
          >
            {t("restore")}
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="px-3 py-1.5 rounded text-amber-900 hover:bg-amber-100"
          >
            {t("discard")}
          </button>
        </div>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <h3 className="font-bold text-lg mb-1">{t("confirmTitle")}</h3>
        <p className="text-sm text-gray-500 mb-6">{t("confirmBody")}</p>

        <div className="flex gap-3 justify-end">
          <button
            onClick={() => setConfirmOpen(false)}
            className="cursor-pointer font-bold px-6 py-2 rounded text-sm
              border border-border hover:bg-gray-50 transition duration-300"
          >
            {t("cancel")}
          </button>
          <button
            onClick={confirmDiscard}
            className="cursor-pointer font-bold px-6 py-2 rounded text-sm
              text-white bg-red-600 hover:bg-red-700 transition duration-300"
          >
            {t("confirmYes")}
          </button>
        </div>
      </Modal>
    </>
  );
}
