"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Editor } from "@/components/Editor";
import { FormInput, FieldLabel } from "@/components/ui/FormControls";
import { parseApiError } from "@/lib/parseApiError";

export default function NewNotePage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);

    const res = await fetch("/api/admin/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        body,
      }),
    });

    setLoading(false);

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    const note = await res.json();
    router.push(`/admin/notes/${note.slug}`);
  }

  return (
    <div className="p-8 mx-auto">
      <h1 className="text-2xl font-bold mb-6">New article</h1>
      <p className="text-gray-500 text-sm mb-6">
        Write the Ukrainian original. English translation can be added on the next step.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="title">Title (UK)</FieldLabel>
          <FormInput id="title" name="title" type="text" required />
        </div>

        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="description" hint="SEO summary, 150–160 chars">
            Description (UK)
          </FieldLabel>
          <FormInput id="description" name="description" type="text" required />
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
