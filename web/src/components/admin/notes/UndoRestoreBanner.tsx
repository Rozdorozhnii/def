"use client";

import { useTranslations } from "next-intl";

interface Props {
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoRestoreBanner({ onUndo, onDismiss }: Props) {
  const t = useTranslations("DraftBanner");

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded border border-green-300 bg-green-50 text-sm">
      <span className="text-green-900">{t("restored")}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onUndo}
          className="px-3 py-1.5 rounded border border-green-700 text-green-900 hover:bg-green-100"
        >
          {t("undoRestore")}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="px-3 py-1.5 rounded text-green-900 hover:bg-green-100"
        >
          {t("dismiss")}
        </button>
      </div>
    </div>
  );
}
