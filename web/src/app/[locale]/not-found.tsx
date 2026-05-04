import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-7xl font-bold mb-4">{t("heading")}</h1>
      <p className="text-neutral-600 mb-6">{t("message")}</p>
      <Link href="/" className="text-sm text-blue-500 hover:underline">
        {t("backHome")}
      </Link>
    </div>
  );
}
