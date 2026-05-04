import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";

import { getCurrentUser } from "@/lib/auth/getCurrentUser";

export default async function AdminUsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const locale = await getLocale();

  if (user?.role !== "super_admin") {
    redirect(`/${locale}/admin`);
  }

  return <>{children}</>;
}
