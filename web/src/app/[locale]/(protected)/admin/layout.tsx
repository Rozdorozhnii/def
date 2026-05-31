import { getLocale } from "next-intl/server";

import { UserRole } from "@contracts/auth";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const locale = await getLocale();

  if (!user?.role) {
    redirect({ href: "/", locale });
  }

  return (
    <>
      <header className="border-b border-gray-200">
        <AdminNav
          showManageRoles={user!.role === UserRole.SUPER_ADMIN}
          showSettings={user!.role === UserRole.SUPER_ADMIN}
          showJars={user!.role === UserRole.SUPER_ADMIN}
        />
      </header>
      {children}
    </>
  );
}
