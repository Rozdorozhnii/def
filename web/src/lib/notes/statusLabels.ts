import type { NoteStatus, TranslationStatus } from "@contracts/notes";

// --- Note status ---

export const NOTE_STATUS_LABEL: Record<NoteStatus, string> = {
  draft: "Draft",
  review: "In Review",
  published: "Published",
};

export const NOTE_STATUS_BADGE: Record<
  NoteStatus,
  { label: string; cls: string }
> = {
  draft: {
    label: "Draft",
    cls: "bg-gray-100 text-gray-600 border border-gray-200",
  },
  review: {
    label: "In Review",
    cls: "bg-blue-50 text-blue-600 border border-blue-200",
  },
  published: {
    label: "Published",
    cls: "bg-green-50 text-green-700 border border-green-200",
  },
};

// Synthetic indicator — article was edited after publish, needs admin attention.
export const NEEDS_REPUBLISH_BADGE = {
  label: "Needs republish",
  cls: "bg-amber-50 text-amber-700 border border-amber-200",
};

// --- Translation status (per-locale workflow) ---

export const TRANSLATION_STATUS_LABEL: Record<TranslationStatus, string> = {
  ai_draft: "AI draft",
  draft: "Draft",
  pending_review: "Pending review",
  approved: "Approved",
};

export const TRANSLATION_STATUS_BADGE: Record<
  TranslationStatus,
  { label: string; cls: string }
> = {
  ai_draft: {
    label: "AI draft",
    cls: "bg-amber-50 text-amber-700 border border-amber-200",
  },
  draft: {
    label: "Draft",
    cls: "bg-gray-100 text-gray-500 border border-gray-200",
  },
  pending_review: {
    label: "Pending",
    cls: "bg-blue-50 text-blue-600 border border-blue-200",
  },
  approved: {
    label: "Approved",
    cls: "bg-green-50 text-green-700 border border-green-200",
  },
};
