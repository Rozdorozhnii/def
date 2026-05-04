"use client";

import { usePathname, useRouter } from "@/i18n/navigation";

const LOCALE_LABELS: Record<string, string> = {
  en: "EN",
  uk: "UK",
  de: "DE",
  fr: "FR",
  pl: "PL",
  nl: "NL",
  es: "ES",
  it: "IT",
  pt: "PT",
};

interface Props {
  locales: string[];
  currentLocale: string;
}

export function LocaleSwitcherSelect({ locales, currentLocale }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <select
      value={currentLocale}
      onChange={(e) => router.replace(pathname, { locale: e.target.value })}
      className="text-sm text-gray-500 bg-transparent border-none cursor-pointer hover:text-black transition outline-none"
      aria-label="Switch language"
    >
      {locales.map((locale) => (
        <option key={locale} value={locale}>
          {LOCALE_LABELS[locale] ?? locale.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
