import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

export default async function AdminUsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const locale = await getLocale();

  if (user?.role !== "super_admin") {
    redirect({ href: "/admin", locale });
  }

  return <>{children}</>;
}
