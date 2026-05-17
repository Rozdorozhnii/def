import type { Metadata } from "next";
import { Geist, Geist_Mono, Unbounded } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JarUpdateToast } from "@/components/JarUpdateToast";
import Script from "next/script";
import { ThemeProvider } from "@/components/ThemeProvider";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "Pray for Ukraine",
    template: "%s | Pray for Ukraine",
  },
  description:
    "Stories, updates and reports from Ukraine. Support the defenders.",
};

// Inline script runs before paint — prevents theme flash on load.
const themeScript = `(() => {
  try {
    const t = localStorage.getItem('theme');
    const dark = t === 'dark' || ((!t || t === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  } catch {}
})();`;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();

  const messages = await getMessages();

  let toastTriggerDelaySeconds = 240;
  let toastCooldownSeconds = 600;
  try {
    const res = await fetch(`${process.env.NOTES_URL}/notes/settings`, {
      next: { revalidate: 300, tags: ["settings"] },
    });
    if (res.ok) {
      const settings = await res.json();
      toastTriggerDelaySeconds = settings.toastTriggerDelaySeconds ?? 240;
      toastCooldownSeconds = settings.toastCooldownSeconds ?? 600;
    }
  } catch {
    // use defaults
  }

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${unbounded.variable} antialiased flex flex-col min-h-screen`}
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider>
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
            <JarUpdateToast
              triggerDelayMs={toastTriggerDelaySeconds * 1000}
              cooldownMs={toastCooldownSeconds * 1000}
            />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
