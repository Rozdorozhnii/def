"use client";

import { useEffect, useState } from "react";

import type { NoteOriginal } from "@contracts/notes";
import { Editor } from "@/components/Editor";
import { FormInput, FieldLabel } from "@/components/ui/FormControls";
import { DraftRestoreBanner } from "@/components/admin/notes/DraftRestoreBanner";
import { UndoRestoreBanner } from "@/components/admin/notes/UndoRestoreBanner";
import { parseApiError } from "@/lib/parseApiError";
import { useAutosaveDraft } from "@/lib/useAutosaveDraft";

interface Props {
  slug: string;
  initial: NoteOriginal;
  userId: string | null;
}

interface DraftShape {
  title: string;
  description: string;
  body: string;
}

export function OriginalForm({ slug, initial, userId }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [body, setBody] = useState(initial.body);
  const [restorableAt, setRestorableAt] = useState<number | null>(null);
  const [undoAvailable, setUndoAvailable] = useState(false);

  // Until userId is known, write under a holding key so cross-user leakage can't happen.
  const draftKey = userId
    ? `draft:original:${slug}:${userId}`
    : `draft:original:${slug}:__pending__`;

  const baseline: DraftShape = {
    title: initial.title,
    description: initial.description,
    body: initial.body,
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
        (title === initial.title &&
          description === initial.description &&
          body === initial.body),
    },
  );

  useEffect(() => {
    if (!userId) return;
    const saved = loadDraft();
    if (!saved) return;

    // Stale check: if server-known state changed since the draft was written,
    // the draft is from a different version of the article — drop it silently.
    const savedBaseline = saved.baseline;
    const baselineChanged =
      !savedBaseline ||
      savedBaseline.title !== initial.title ||
      savedBaseline.description !== initial.description ||
      savedBaseline.body !== initial.body;

    if (baselineChanged) {
      clearDraft();
      return;
    }

    // Offer restore only if the draft actually differs from the current state.
    const differsFromInitial =
      saved.data.title !== initial.title ||
      saved.data.description !== initial.description ||
      saved.data.body !== initial.body;

    if (differsFromInitial) setRestorableAt(saved.savedAt);
  }, [loadDraft, clearDraft, userId, initial]);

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
  }

  function undoRestore() {
    const prev = popUndoSnapshot();
    if (prev) {
      setTitle(prev.title);
      setDescription(prev.description);
      setBody(prev.body);
    }
    setUndoAvailable(false);
    // Draft у localStorage живий — повернути жовтий банер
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
    setSuccess(false);
    setLoading(true);

    const res = await fetch(`/api/admin/notes/${slug}/original`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, body }),
    });

    setLoading(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    clearDraft();
    setSuccess(true);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center min-h-9">
        <h2 className="text-lg font-semibold">Ukrainian (original)</h2>
      </div>

      {restorableAt !== null && (
        <DraftRestoreBanner
          savedAt={restorableAt}
          onRestore={restore}
          onDiscard={discard}
        />
      )}

      {undoAvailable && (
        <UndoRestoreBanner onUndo={undoRestore} onDismiss={dismissUndo} />
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="uk-title">Title</FieldLabel>
          <FormInput
            id="uk-title"
            name="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="uk-description">Description</FieldLabel>
          <FormInput
            id="uk-description"
            name="description"
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <FieldLabel>Body</FieldLabel>
          <Editor
            value={body}
            onChange={setBody}
            placeholder="Write the article in Ukrainian..."
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {success && <p className="text-green-600 text-sm">Saved.</p>}

        <button
          type="submit"
          disabled={loading}
          className="cursor-pointer self-start font-bold px-6 py-2 rounded text-sm text-white
            border border-accent bg-accent shadow-md
            hover:bg-white hover:text-accent transition duration-300
            disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Saving…" : "Save"}
        </button>
      </form>
    </section>
  );
}
