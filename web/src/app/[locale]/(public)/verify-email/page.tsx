"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";
import { mutate } from "swr";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("VerifyEmail");
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      setStatus("error");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ token }),
        });

        if (!res.ok) throw new Error();

        await mutate("/api/auth/users");
        setStatus("success");
        setTimeout(() => router.push("/"), 2000);
      } catch {
        setStatus("error");
      }
    };

    verify();
  }, [searchParams, router]);

  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center p-8 rounded-lg shadow-md bg-white border border-[#dfdbd8]">
        {status === "verifying" && (
          <>
            <div className="mx-auto mb-4 h-10 w-10 rounded-full border-4 border-[#ff4102] border-t-transparent animate-spin" />
            <h1 className="text-xl font-bold mb-2">{t("verifyingTitle")}</h1>
            <p className="text-sm text-gray-500">{t("verifyingSubtitle")}</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto mb-4 text-4xl">✅</div>
            <h1 className="text-xl font-bold mb-2">{t("successTitle")}</h1>
            <p className="text-sm text-gray-500">{t("successSubtitle")}</p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto mb-4 text-4xl">❌</div>
            <h1 className="text-xl font-bold mb-2">{t("errorTitle")}</h1>
            <p className="text-sm text-gray-500 mb-6">{t("errorSubtitle")}</p>
            <Link
              href="/login"
              className="cursor-pointer inline-block font-bold px-6 py-2.5 rounded text-sm text-white
                border border-[#ff4102] bg-[#ff4102] shadow-md
                hover:bg-white hover:text-[#ff4102] transition duration-300"
            >
              {t("backToLogin")}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
