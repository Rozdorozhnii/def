"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";

import type { NoteTranslation } from "@contracts/notes";
import { Editor } from "@/components/Editor";
import { FormInput, FieldLabel } from "@/components/ui/FormControls";
import { DraftRestoreBanner } from "@/components/admin/notes/DraftRestoreBanner";
import { UndoRestoreBanner } from "@/components/admin/notes/UndoRestoreBanner";
import { parseApiError } from "@/lib/parseApiError";
import { useAutosaveDraft } from "@/lib/useAutosaveDraft";

interface Props {
  slug: string;
  locale: string;
  initial?: NoteTranslation;
  isAdmin: boolean;
  userId: string | null;
}

interface DraftShape {
  title: string;
  description: string;
  body: string;
}

export function TranslationForm({
  slug,
  locale,
  initial,
  isAdmin,
  userId,
}: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actioning, setActioning] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [isDirty, setIsDirty] = useState(false);
  const [restorableAt, setRestorableAt] = useState<number | null>(null);
  const [undoAvailable, setUndoAvailable] = useState(false);

  const draftKey = userId
    ? `draft:translation:${slug}:${locale}:${userId}`
    : `draft:translation:${slug}:${locale}:__pending__`;

  const baseline: DraftShape = {
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    body: initial?.body ?? "",
  };

  const {
    loadDraft,
    clearDraft,
    pushUndoSnapshot,
    popUndoSnapshot,
    clearUndoSnapshot,
  } = useAutosaveDraft<DraftShape>(
    draftKey,
    { title, description, body },
    {
      baseline,
      isPristine: () =>
        !userId ||
        (title === baseline.title &&
          description === baseline.description &&
          body === baseline.body),
    },
  );

  useEffect(() => {
    if (!userId) return;
    const saved = loadDraft();
    if (!saved) return;

    const savedBaseline = saved.baseline;
    const baselineChanged =
      !savedBaseline ||
      savedBaseline.title !== baseline.title ||
      savedBaseline.description !== baseline.description ||
      savedBaseline.body !== baseline.body;

    if (baselineChanged) {
      clearDraft();
      return;
    }

    const differsFromInitial =
      saved.data.title !== baseline.title ||
      saved.data.description !== baseline.description ||
      saved.data.body !== baseline.body;

    if (differsFromInitial) setRestorableAt(saved.savedAt);
  }, [loadDraft, clearDraft, userId, baseline.title, baseline.description, baseline.body]);

  function restore() {
    const saved = loadDraft();
    if (!saved) {
      setRestorableAt(null);
      return;
    }
    pushUndoSnapshot({ title, description, body });
    setTitle(saved.data.title);
    setDescription(saved.data.description);
    setBody(saved.data.body);
    setRestorableAt(null);
    setUndoAvailable(true);
    setIsDirty(true);
    setSuccess(false);
  }

  function undoRestore() {
    const prev = popUndoSnapshot();
    if (prev) {
      setTitle(prev.title);
      setDescription(prev.description);
      setBody(prev.body);
    }
    setUndoAvailable(false);
    const saved = loadDraft();
    if (saved) setRestorableAt(saved.savedAt);
  }

  function dismissUndo() {
    clearUndoSnapshot();
    setUndoAvailable(false);
  }

  function discard() {
    clearDraft();
    setRestorableAt(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const res = await fetch(`/api/admin/notes/${slug}/translations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, title, description, body }),
    });

    setSaving(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    clearDraft();
    setSuccess(true);
    setIsDirty(false);

    const updated = await res.json();
    if (updated.slug && updated.slug !== slug) {
      router.push(`/admin/notes/${updated.slug}`);
    } else {
      startTransition(() => router.refresh());
    }
  }

  async function submitForReview() {
    setError(null);
    setActioning(true);

    const res = await fetch(
      `/api/admin/notes/${slug}/translations/${locale}/submit`,
      { method: "PATCH" },
    );

    setActioning(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    startTransition(() => router.refresh());
  }

  async function revokeReview() {
    setError(null);
    setActioning(true);

    const res = await fetch(
      `/api/admin/notes/${slug}/translations/${locale}/revoke`,
      { method: "PATCH" },
    );

    setActioning(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    startTransition(() => router.refresh());
  }

  async function approve() {
    setError(null);
    setActioning(true);

    const res = await fetch(
      `/api/admin/notes/${slug}/translations/${locale}/approve`,
      { method: "PATCH" },
    );

    setActioning(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    const updated = await res.json();
    if (updated.slug && updated.slug !== slug) {
      router.push(`/admin/notes/${updated.slug}`);
    } else {
      startTransition(() => router.refresh());
    }
  }

  async function requestCorrection() {
    setError(null);
    setActioning(true);

    const res = await fetch(
      `/api/admin/notes/${slug}/translations/${locale}/request-correction`,
      { method: "PATCH" },
    );

    setActioning(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    startTransition(() => router.refresh());
  }

  const status = initial?.status;
  const isLocked = !isAdmin && status === "approved";

  return (
    <section>
      {isLocked ? (
        <div className="flex flex-col gap-4">
          <div className="border border-green-200 bg-green-50 rounded-lg px-4 py-3 text-sm text-green-700">
            This translation has been approved and is locked for editing.
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-gray-500">Title</span>
            <p className="text-sm">{initial?.title}</p>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-gray-500">
              Description
            </span>
            <p className="text-sm">{initial?.description}</p>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-gray-500">Body</span>
            <div
              className="prose prose-sm max-w-none text-sm"
              dangerouslySetInnerHTML={{ __html: initial?.body ?? "" }}
            />
          </div>
        </div>
      ) : (
        <>
          {restorableAt !== null && (
            <div className="mb-4">
              <DraftRestoreBanner
                savedAt={restorableAt}
                onRestore={restore}
                onDiscard={discard}
              />
            </div>
          )}

          {undoAvailable && (
            <div className="mb-4">
              <UndoRestoreBanner onUndo={undoRestore} onDismiss={dismissUndo} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`${locale}-title`}>Title</FieldLabel>
              <FormInput
                id={`${locale}-title`}
                name="title"
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                  setSuccess(false);
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor={`${locale}-description`}>
                Description
              </FieldLabel>
              <FormInput
                id={`${locale}-description`}
                name="description"
                type="text"
                required
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsDirty(true);
                  setSuccess(false);
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <FieldLabel>Body</FieldLabel>
              <Editor
                value={body}
                onChange={(val) => {
                  setBody(val);
                  setIsDirty(true);
                  setSuccess(false);
                }}
                placeholder="Write the translation..."
              />
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}
            {success && <p className="text-green-600 text-sm">Saved.</p>}

            <div className="flex gap-3 flex-wrap">
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer font-bold px-6 py-2 rounded text-sm text-white
                  border border-accent bg-accent shadow-md
                  hover:bg-white hover:text-accent transition duration-300
                  disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>

              {!isAdmin &&
                (status === "draft" || status === "ai_draft") &&
                initial && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={submitForReview}
                      disabled={actioning || isDirty}
                      className="border px-4 py-2 rounded text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actioning ? "Submitting…" : "Submit for review"}
                    </button>
                    {isDirty && (
                      <span className="text-xs text-amber-600">
                        Save your changes first
                      </span>
                    )}
                  </div>
                )}

              {!isAdmin && status === "pending_review" && (
                <button
                  type="button"
                  onClick={revokeReview}
                  disabled={actioning}
                  className="border px-4 py-2 rounded text-sm hover:bg-gray-50 disabled:opacity-50"
                >
                  {actioning ? "Revoking…" : "Revoke review"}
                </button>
              )}

              {isAdmin &&
                (status === "draft" ||
                  status === "ai_draft" ||
                  status === "pending_review") && (
                  <button
                    type="button"
                    onClick={approve}
                    disabled={actioning}
                    className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 disabled:opacity-50"
                  >
                    {actioning ? "Approving…" : "Approve"}
                  </button>
                )}

              {isAdmin && status === "approved" && (
                <button
                  type="button"
                  onClick={requestCorrection}
                  disabled={actioning}
                  className="border border-amber-500 text-amber-600 px-4 py-2 rounded text-sm hover:bg-amber-50 disabled:opacity-50"
                >
                  {actioning ? "Requesting…" : "Request correction"}
                </button>
              )}
            </div>
          </form>
        </>
      )}

      {error && isLocked && (
        <p className="text-red-500 text-sm mt-2">{error}</p>
      )}
    </section>
  );
}
