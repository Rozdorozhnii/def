"use client";

import { useState } from "react";

import type { NoteTranslation, TranslationStatus } from "@contracts/notes";
import { TranslationForm } from "./TranslationForm";
import { TRANSLATION_STATUS_BADGE } from "@/lib/notes/statusLabels";
import { FormSelect } from "@/components/ui/FormControls";

interface Props {
  slug: string;
  locales: string[];
  translations: Record<string, NoteTranslation>;
  isAdmin: boolean;
  userId: string | null;
}

function statusBadge(status: TranslationStatus | undefined) {
  if (!status) return null;
  const badge = TRANSLATION_STATUS_BADGE[status];
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${badge.cls}`}>
      {badge.label}
    </span>
  );
}

export function TranslationPanel({
  slug,
  locales,
  translations,
  isAdmin,
  userId,
}: Props) {
  const [activeLocale, setActiveLocale] = useState(locales[0] ?? "");

  if (locales.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Translation</h2>
        <p className="text-sm text-gray-400">
          No translation locales assigned for this user.
        </p>
      </div>
    );
  }

  const activeTranslation = translations[activeLocale] as
    | NoteTranslation
    | undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold">Translation</h2>
        {locales.length > 1 ? (
          <FormSelect
            value={activeLocale}
            onChange={(e) => setActiveLocale(e.target.value)}
          >
            {locales.map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </FormSelect>
        ) : (
          <span className="text-sm font-mono text-gray-500">
            {activeLocale.toUpperCase()}
          </span>
        )}
        {statusBadge(activeTranslation?.status)}
      </div>

      <TranslationForm
        key={activeLocale}
        slug={slug}
        locale={activeLocale}
        initial={activeTranslation}
        isAdmin={isAdmin}
        userId={userId}
      />
    </div>
  );
}
