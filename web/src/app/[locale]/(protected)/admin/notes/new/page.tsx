"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Editor } from "@/components/Editor";
import { FormInput, FieldLabel } from "@/components/ui/FormControls";
import { DraftRestoreBanner } from "@/components/admin/notes/DraftRestoreBanner";
import { UndoRestoreBanner } from "@/components/admin/notes/UndoRestoreBanner";
import { useAuth } from "@/lib/auth/useAuth";
import { parseApiError } from "@/lib/parseApiError";
import { useAutosaveDraft } from "@/lib/useAutosaveDraft";

interface DraftShape {
  title: string;
  description: string;
  body: string;
}

export default function NewNotePage() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.user?.id ?? null;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [body, setBody] = useState("");
  const [restorableAt, setRestorableAt] = useState<number | null>(null);
  const [undoAvailable, setUndoAvailable] = useState(false);

  // Disable autosave until userId is known — otherwise we'd write to a
  // "draft:new:null" key that would later be inaccessible after login resolves.
  const draftKey = userId ? `draft:new:${userId}` : "draft:new:__pending__";

  const {
    loadDraft,
    clearDraft,
    pushUndoSnapshot,
    popUndoSnapshot,
    clearUndoSnapshot,
  } = useAutosaveDraft<DraftShape>(
    draftKey,
    { title, description, body },
    { isPristine: () => !userId || (!title && !description && !body) },
  );

  // On mount (and when userId resolves), check for a non-empty saved draft.
  useEffect(() => {
    if (!userId) return;
    const saved = loadDraft();
    if (!saved) return;
    const { title: t, description: d, body: b } = saved.data;
    if (t || d || b) setRestorableAt(saved.savedAt);
  }, [loadDraft, userId]);

  function restore() {
    const saved = loadDraft();
    if (!saved) {
      setRestorableAt(null);
      return;
    }
    // Save current pre-restore state to sessionStorage so the user can undo
    // the restore action within the same tab.
    pushUndoSnapshot({ title, description, body });
    setTitle(saved.data.title);
    setDescription(saved.data.description);
    setBody(saved.data.body);
    setRestorableAt(null);
    setUndoAvailable(true);
    console.log("[draft] restored, undo snapshot pushed");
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
    setLoading(true);

    const res = await fetch("/api/admin/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, body }),
    });

    setLoading(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    clearDraft();
    const note = await res.json();
    router.push(`/admin/notes/${note.slug}`);
  }

  return (
    <div className="p-8 mx-auto">
      <h1 className="text-2xl font-bold mb-6">New article</h1>
      <p className="text-gray-500 text-sm mb-6">
        Write the Ukrainian original. English translation can be added on the next step.
      </p>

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
          <FieldLabel htmlFor="title">Title (UK)</FieldLabel>
          <FormInput
            id="title"
            name="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="description" hint="SEO summary, 150–160 chars">
            Description (UK)
          </FieldLabel>
          <FormInput
            id="description"
            name="description"
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <FieldLabel>Body (UK)</FieldLabel>
          <Editor
            value={body}
            onChange={setBody}
            placeholder="Write the article in Ukrainian..."
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer font-bold px-6 py-2 rounded text-sm text-white
              border border-accent bg-accent shadow-md
              hover:bg-white hover:text-accent transition duration-300
              disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create draft"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 rounded border text-sm hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
