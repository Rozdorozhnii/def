import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JarUpdateToast } from "@/components/JarUpdateToast";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Pray for Ukraine",
    template: "%s | Pray for Ukraine",
  },
  description:
    "Stories, updates and reports from Ukraine. Support the defenders.",
};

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
    <html lang={locale}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}
      >
        <NextIntlClientProvider messages={messages}>
          <Header />
          <div className="flex-1">{children}</div>
          <Footer />
          <JarUpdateToast
            triggerDelayMs={toastTriggerDelaySeconds * 1000}
            cooldownMs={toastCooldownSeconds * 1000}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
