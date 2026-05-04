import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function Footer() {
  const t = useTranslations("Footer");

  return (
    <footer className="border-t border-[#dfdbd8] mt-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-center gap-4 text-sm text-gray-500">
        <span>{t("copyright", { year: new Date().getFullYear() })}</span>
        <span>|</span>
        <Link href="/about" className="hover:text-black transition">{t("about")}</Link>
        <span>|</span>
        <Link href="/contact" className="hover:text-black transition">{t("contact")}</Link>
      </div>
    </footer>
  );
}
