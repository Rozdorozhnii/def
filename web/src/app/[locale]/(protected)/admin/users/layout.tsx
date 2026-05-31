import { getLocale } from "next-intl/server";

import { UserRole } from "@contracts/auth";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

export default async function AdminUsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const locale = await getLocale();

  if (user?.role !== UserRole.SUPER_ADMIN) {
    redirect({ href: "/admin", locale });
  }

  return <>{children}</>;
}
