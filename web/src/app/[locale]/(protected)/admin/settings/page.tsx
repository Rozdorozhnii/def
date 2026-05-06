export const dynamic = "force-dynamic";

import { serverFetch } from "@/lib/auth/serverFetch";
import { getBaseUrl } from "@/shared/server/getBaseUrl";
import { LocalesEditor } from "@/components/admin/settings/LocalesEditor";
import { ToastSettingsEditor } from "@/components/admin/settings/ToastSettingsEditor";
import type { SiteSettings } from "@contracts/notes";

const FALLBACK: SiteSettings = {
  knownLocales: ["en"],
  supportedLocales: ["en"],
  toastTriggerDelaySeconds: 240,
  toastCooldownSeconds: 600,
};

export default async function SettingsPage() {
  const baseUrl = await getBaseUrl();
  const res = await serverFetch(`${baseUrl}/api/admin/settings/locales`);
  const settings: SiteSettings = res.ok
    ? ((await res.json()) as SiteSettings)
    : FALLBACK;

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Settings</h1>
      <p className="text-sm text-gray-500 mb-8">
        Manage which locales are available for translation.
      </p>
      <LocalesEditor
        knownLocales={settings.knownLocales ?? settings.supportedLocales ?? []}
        supportedLocales={settings.supportedLocales ?? []}
      />
      <div className="mt-10 pt-10 border-t border-[#dfdbd8]">
        <ToastSettingsEditor
          initialTriggerDelay={settings.toastTriggerDelaySeconds ?? 240}
          initialCooldown={settings.toastCooldownSeconds ?? 600}
        />
      </div>
    </div>
  );
}