import { getLocale } from "next-intl/server";

import { getActiveLocales } from "@/i18n/getActiveLocales";
import { LocaleSwitcherSelect } from "./LocaleSwitcherSelect";

export async function LocaleSwitcher() {
  const [activeLocales, currentLocale] = await Promise.all([
    getActiveLocales(),
    getLocale(),
  ]);

  if (activeLocales.length <= 1) return null;

  return (
    <LocaleSwitcherSelect locales={activeLocales} currentLocale={currentLocale} />
  );
}
