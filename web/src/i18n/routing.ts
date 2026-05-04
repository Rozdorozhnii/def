import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "uk", "de", "fr", "pl", "nl", "es", "it", "pt"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});
