import { getLocale } from "next-intl/server";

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
          showManageRoles={user!.role === "super_admin"}
          showSettings={user!.role === "super_admin"}
          showJars={user!.role === "super_admin"}
        />
      </header>
      {children}
    </>
  );
}
