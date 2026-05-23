import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import type { Note } from "@contracts/notes";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const NOTES_URL = process.env.NOTES_URL ?? "http://localhost:3001";

function localeUrl(locale: string, path: string): string {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return `${SITE_URL}${prefix}${path}`;
}

// Only locales that actually have content for this note
function availableLocales(note: Note): string[] {
  const has = new Set<string>(["uk"]);
  for (const locale of Object.keys(note.translations ?? {})) {
    has.add(locale);
  }
  return [...has].filter((l) => (routing.locales as readonly string[]).includes(l));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [notesRes, settingsRes] = await Promise.all([
    fetch(`${NOTES_URL}/notes/published/all`, {
      headers: { "x-internal-token": process.env.ISR_SECRET ?? "" },
      next: { tags: ["notes"], revalidate: 3600 },
    }),
    fetch(`${NOTES_URL}/notes/settings`, {
      next: { tags: ["settings"], revalidate: 60 },
    }),
  ]);

  const notes: Note[] = notesRes.ok ? await notesRes.json() : [];
  const settings = settingsRes.ok ? await settingsRes.json() : null;

  // Home page alternates: uk (always) + activeLocales from settings
  const activeLocales: string[] = settings?.supportedLocales ?? ["en"];
  const homeLocales = [...new Set(["uk", ...activeLocales])].filter((l) =>
    (routing.locales as readonly string[]).includes(l)
  );

  const noteEntries: MetadataRoute.Sitemap = notes.map((note) => {
    const locales = availableLocales(note);
    return {
      url: localeUrl(routing.defaultLocale, `/notes/${note.slug}`),
      lastModified: note.publishedAt ? new Date(note.publishedAt) : undefined,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: {
        languages: {
          "x-default": localeUrl(routing.defaultLocale, `/notes/${note.slug}`),
          ...Object.fromEntries(
            locales.map((l) => [l, localeUrl(l, `/notes/${note.slug}`)])
          ),
        },
      },
    };
  });

  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "daily",
      priority: 1.0,
      alternates: {
        languages: {
          "x-default": `${SITE_URL}/`,
          ...Object.fromEntries(homeLocales.map((l) => [l, localeUrl(l, "/")])),
        },
      },
    },
    ...noteEntries,
  ];
}
