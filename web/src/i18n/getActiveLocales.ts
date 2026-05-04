import { cache } from "react";

export const getActiveLocales = cache(async (): Promise<string[]> => {
  try {
    const res = await fetch(`${process.env.NOTES_URL}/notes/settings`, {
      next: { revalidate: 60, tags: ["settings"] },
    });
    if (res.ok) {
      const settings = await res.json();
      return (settings.supportedLocales as string[]) ?? ["en"];
    }
  } catch {
    // Settings unavailable
  }
  return ["en"];
});