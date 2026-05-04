"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";

import { isPasswordValid } from "@/lib/password";
import { PasswordRequirements } from "@/components/PasswordRequirements";

const inputClass = "border border-[#dfdbd8] rounded-lg px-2.5 py-[7px] outline-none w-full";
const labelClass = "mb-2.5 block font-bold";
const eyeClass = (visible: boolean) =>
  `block absolute cursor-pointer right-2 top-[51px] w-[30px] h-[30px] bg-no-repeat bg-center bg-[length:26px_26px] ${
    visible ? "bg-[url('/icons/icon-show.svg')]" : "bg-[url('/icons/icon-hide.svg')]"
  }`;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("ResetPassword");
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isVisibleConfirm, setIsVisibleConfirm] = useState(false);

  if (token === "") {
    return (
      <main className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center p-8 rounded-lg shadow-md bg-white border border-[#dfdbd8]">
          <div className="text-4xl mb-4">❌</div>
          <h1 className="text-xl font-bold mb-2">{t("invalidTitle")}</h1>
          <p className="text-sm text-gray-500 mb-6">{t("invalidMessage")}</p>
          <Link
            href="/login"
            className="cursor-pointer inline-block font-bold px-6 py-2.5 rounded text-sm text-white
              border border-[#ff4102] bg-[#ff4102] shadow-md
              hover:bg-white hover:text-[#ff4102] transition duration-300"
          >
            {t("backToLogin")}
          </Link>
        </div>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!isPasswordValid(password)) {
      setError(t("errorPasswordRequirements"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("errorPasswordMismatch"));
      return;
    }

    setLoading(true);

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword: password }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || t("errorInvalidLink"));
      return;
    }

    router.push("/login");
  };

  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md p-8 rounded-lg shadow-md bg-white border border-[#dfdbd8]">
        <h1 className="text-2xl font-bold mb-2">{t("title")}</h1>
        <p className="text-sm text-gray-500 mb-6">{t("subtitle")}</p>

        <form onSubmit={handleSubmit}>
          <div className="relative py-3">
            <label className={labelClass} htmlFor="password">{t("newPassword")}</label>
            <input
              className={inputClass}
              id="password"
              type={isVisible ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
            <span className={eyeClass(isVisible)} onClick={() => setIsVisible(!isVisible)} />
            <PasswordRequirements password={password} />
          </div>

          <div className="relative py-3">
            <label className={labelClass} htmlFor="confirmPassword">{t("confirmPassword")}</label>
            <input
              className={inputClass}
              id="confirmPassword"
              type={isVisibleConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <span className={eyeClass(isVisibleConfirm)} onClick={() => setIsVisibleConfirm(!isVisibleConfirm)} />
          </div>

          {error && <p className="text-red-500 text-sm mb-2">{error}</p>}

          <div className="pt-3">
            <button
              type="submit"
              disabled={!isPasswordValid(password) || !confirmPassword || loading}
              className="cursor-pointer font-bold w-full h-[50px] rounded-[38px] text-white
                border border-[#ff4102] bg-[#ff4102] shadow-md
                hover:bg-white hover:text-[#ff4102] hover:shadow-xl transition duration-300
                disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? t("saving") : t("submit")}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="cursor-pointer text-sm text-gray-500 hover:text-black transition duration-200"
          >
            {t("backToLoginLink")}
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}