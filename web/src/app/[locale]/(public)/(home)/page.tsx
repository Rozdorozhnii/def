import { getTranslations } from "next-intl/server";

import NotesList from "@/components/NotesList";
import { getBaseUrl } from "@/shared/server/getBaseUrl";

export default async function Home() {
  const t = await getTranslations("Home");
  const baseUrl = await getBaseUrl();

  const response = await fetch(`${baseUrl}/api/notes`, {
    next: { tags: ["notes"], revalidate: 3600 },
  });

  const notes = response.ok ? await response.json() : [];

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold mb-2">{t("title")}</h1>
      <p className="text-gray-500 mb-8 text-sm">{t("subtitle")}</p>
      <NotesList notes={notes} />
    </main>
  );
}
