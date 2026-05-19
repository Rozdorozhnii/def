import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AuthStatus } from "./AuthStatus";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileNav } from "./MobileNav";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const t = useTranslations("Header");

  const NAV_LINKS = [
    { href: "/", label: t("home") },
    { href: "/notes", label: t("articles") },
    { href: "/about", label: t("about") },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border-b border-border dark:border-gray-800">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center">
          <MobileNav links={NAV_LINKS} mobileExtras={<LocaleSwitcher />} />
        </div>
        <Link
          href="/"
          className="font-bold text-lg tracking-tight hover:opacity-80 transition whitespace-nowrap dark:text-gray-100 shrink-0"
        >
          🇺🇦 Pray for Ukraine
        </Link>
        <div className="flex-1 min-w-0 flex justify-end items-center gap-2 text-sm">
          <span className="hidden min-[480px]:flex">
            <ThemeToggle />
          </span>
          <span className="hidden min-[480px]:flex">
            <LocaleSwitcher />
          </span>
          <AuthStatus />
        </div>
      </div>

      <div className="hidden md:block border-t border-border dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-center gap-8 text-sm">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white transition"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
