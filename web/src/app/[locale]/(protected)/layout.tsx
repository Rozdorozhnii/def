import { headers } from "next/headers";
import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Skip auth check on prefetch — a Server Component redirect from a prefetch
  // response gets cached in the router cache and is followed on real navigation
  // without running this layout again, causing spurious login flashes when the
  // refresh token is still valid. Real navigation re-runs middleware (which
  // refreshes the token) and this layout (with fresh auth). For unauthenticated
  // prefetches, downstream serverFetch calls return 401 and the page renders
  // empty — real navigation then overwrites that cache entry.
  const headersList = await headers();
  if (headersList.get("next-router-prefetch") === "1") {
    return <>{children}</>;
  }

  const user = await getCurrentUser();

  if (!user) {
    const locale = await getLocale();
    redirect({ href: "/login", locale });
  }

  return <>{children}</>;
}

export const dynamic = "force-dynamic";
