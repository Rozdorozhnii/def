import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import type { Note } from "@contracts/notes";
import { getBaseUrl } from "@/shared/server/getBaseUrl";
import { DonationBlock } from "@/components/DonationBlock";

export default async function NotePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const baseUrl = await getBaseUrl();

  const response = await fetch(`${baseUrl}/api/notes/${slug}`, {
    next: { tags: ["notes"], revalidate: 3600 },
  });

  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Failed to load note");

  const note: Note = await response.json();
  const translation = note.translations?.en;

  const pageUrl = `${baseUrl}/notes/${slug}`;
  const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      {/* Back link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-black transition mb-8"
      >
        ← Back to articles
      </Link>

      {/* Article header */}
      <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-4">
        {translation?.title}
      </h1>

      {translation?.description && (
        <p className="text-lg text-gray-500 mb-6 leading-relaxed">
          {translation.description}
        </p>
      )}

      {note.publishedAt && (
        <p className="text-xs text-gray-400 mb-10 pb-10 border-b border-[#dfdbd8]">
          {new Date(note.publishedAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      )}

      {/* Article body — prose styles raw HTML from Tiptap */}
      <div
        className="prose prose-neutral max-w-none"
        dangerouslySetInnerHTML={{ __html: translation?.body ?? "" }}
      />

      <div className="mt-10 pt-10 border-t border-[#dfdbd8] flex items-center gap-3">
        <span className="text-sm text-gray-500">Share this article:</span>
        <a
          href={shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs text-white bg-[#1877F2] hover:bg-[#166fe5] transition px-3 py-1.5 rounded-md"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
          </svg>
          Facebook
        </a>
      </div>

      <Suspense fallback={null}>
        <DonationBlock />
      </Suspense>
    </main>
  );
}
