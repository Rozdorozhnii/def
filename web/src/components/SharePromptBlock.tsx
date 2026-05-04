import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

interface Props {
  slug: string;
}

export function SharePromptBlock({ slug }: Props) {
  const t = useTranslations("SharePromptBlock");

  return (
    <aside className="mt-12 border border-gray-200 rounded-xl p-6 bg-gray-50">
      <h2 className="text-base font-semibold mb-2">{t("heading")}</h2>
      <p className="text-sm text-gray-500 mb-4">{t("body")}</p>
      <Link
        href={`/notes/${slug}`}
        locale="en"
        className="inline-block bg-black text-white text-sm px-5 py-2.5 rounded-lg hover:bg-gray-800 transition"
      >
        {t("readInEnglish")}
      </Link>
    </aside>
  );
}
