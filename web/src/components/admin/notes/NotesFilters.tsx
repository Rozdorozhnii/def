"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";
import { FormSelect } from "@/components/ui/FormControls";

interface Props {
  isSuperAdmin: boolean;
  showTranslationFilter: boolean;
  currentStatus: string;
  currentTranslationStatus: string;
  total: number;
}

export function NotesFilters({
  isSuperAdmin,
  showTranslationFilter,
  currentStatus,
  currentTranslationStatus,
  total,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.delete("page"); // reset to first page on filter change
      router.replace(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  return (
    <div className="flex items-center gap-3 mb-4">
      <FormSelect
        value={currentStatus}
        onChange={(e) => update("status", e.target.value)}
      >
        <option value="all">All statuses</option>
        {isSuperAdmin && <option value="draft">Draft</option>}
        <option value="review">In Review</option>
        <option value="published">Published</option>
      </FormSelect>

      {showTranslationFilter && (
        <FormSelect
          value={currentTranslationStatus}
          onChange={(e) => update("translation", e.target.value)}
        >
          <option value="all">All translations</option>
          <option value="ai_draft">AI draft</option>
          <option value="draft">Draft</option>
          <option value="pending_review">Pending review</option>
          <option value="approved">Approved</option>
        </FormSelect>
      )}

      <span className="text-sm text-gray-500">
        {total} article{total !== 1 ? "s" : ""}
      </span>
    </div>
  );
}
