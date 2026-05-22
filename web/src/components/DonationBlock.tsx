import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { Jar } from "@contracts/jars";

// Monobank brand gradient — used on borders + progress bar
const MONO_GRADIENT =
  "linear-gradient(92.12deg, #57b5f9 0%, #da11ba 100%)";

function formatUah(uah: number) {
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "UAH",
    maximumFractionDigits: 0,
  }).format(uah);
}

async function fetchActiveJar(): Promise<Jar | null> {
  try {
    const res = await fetch(`${process.env.JARS_URL}/jars/active`, {
      next: { revalidate: 120, tags: ["active-jar"] },
    });
    if (!res.ok) return null;
    return (await res.json()) as Jar;
  } catch {
    return null;
  }
}

export async function DonationBlock() {
  const t = await getTranslations("DonationBlock");
  const jar = await fetchActiveJar();
  if (!jar) return null;

  const percent =
    jar.goal > 0 ? Math.min(Math.round((jar.balance / jar.goal) * 100), 100) : 0;

  return (
    <aside className="mt-12">
      {/* Gradient border via padding trick + single shadow on the whole block */}
      <div
        className="relative rounded-3xl p-0.75 shadow-[0_0_14px_rgba(0,0,0,0.2)]"
        style={{ background: MONO_GRADIENT }}
      >
        <div className="relative overflow-hidden rounded-[21px] bg-white dark:bg-gray-900">
          <div className="relative p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
            {/* Jar image on Monobank gradient backdrop */}
            <div className="shrink-0 mx-auto sm:mx-0 relative w-40 h-40 flex items-center justify-center">
              <Image
                src="/images/jar_bg.png"
                alt=""
                fill
                className="object-contain rounded-2xl"
                priority={false}
              />
              <Image
                src="/images/jar.png"
                alt=""
                width={110}
                height={130}
                className="relative drop-shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
                priority={false}
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 w-full">
              <p className="text-xs uppercase tracking-widest text-fuchsia-700 dark:text-fuchsia-300 font-mono mb-2">
                {t("label")}
              </p>
              <h2 className="text-lg sm:text-xl font-bold leading-tight mb-1 dark:text-gray-100">
                {jar.title}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-5">
                {t("tagline")}
              </p>

              {/* Progress bar */}
              <div className="w-full h-2.5 bg-gray-200/70 dark:bg-gray-800 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all shadow-[0_0_12px_rgba(218,17,186,0.5)]"
                  style={{ width: `${percent}%`, background: MONO_GRADIENT }}
                />
              </div>

              <div className="flex items-center justify-between text-sm mb-5 font-mono">
                <span className="text-gray-700 dark:text-gray-200">
                  <span className="text-gray-400 dark:text-gray-500 mr-1">
                    {t("raised")}:
                  </span>
                  <span className="font-semibold">{formatUah(jar.balance)}</span>
                </span>
                <span className="text-gray-500 dark:text-gray-400">
                  {formatUah(jar.goal)}{" "}
                  <span className="text-fuchsia-600 dark:text-fuchsia-300 font-semibold">
                    ({percent}%)
                  </span>
                </span>
              </div>

              {/* CTA — black */}
              <a
                href={`https://send.monobank.ua/jar/${jar.jarId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block w-85 max-w-full text-center bg-black text-white font-semibold text-base px-6 py-3.5 rounded-lg transition hover:bg-gray-800 shadow-lg shadow-black/20"
              >
                {t("donate")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}