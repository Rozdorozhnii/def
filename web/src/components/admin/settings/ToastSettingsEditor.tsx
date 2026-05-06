"use client";

import { useState } from "react";

export function ToastSettingsEditor({
  initialTriggerDelay,
  initialCooldown,
}: {
  initialTriggerDelay: number;
  initialCooldown: number;
}) {
  const [triggerDelay, setTriggerDelay] = useState(initialTriggerDelay);
  const [cooldown, setCooldown] = useState(initialCooldown);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(false);

    const res = await fetch("/api/admin/settings/toast", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toastTriggerDelaySeconds: triggerDelay,
        toastCooldownSeconds: cooldown,
      }),
    });

    setSaving(false);

    if (!res.ok) {
      const data = (await res.json()) as { message?: string };
      setError(data.message ?? "Something went wrong");
      return;
    }

    setSuccess(true);
  }

  return (
    <section>
      <h2 className="font-semibold mb-1">Donation impact toast</h2>
      <p className="text-sm text-gray-500 mb-4">
        Controls when and how often visitors see the &ldquo;Za ostannu dobu zadonaчено N грн&rdquo; toast.
        It fires when a reader scrolls to the end of an article, or after the trigger delay if they
        stay on any page — whichever comes first. The cooldown prevents repeat appearances.
      </p>

      <div className="flex flex-col gap-4 mb-4">
        <label className="flex items-center gap-3">
          <span className="text-sm w-40 shrink-0">Trigger delay</span>
          <input
            type="number"
            min={30}
            max={3600}
            value={triggerDelay}
            onChange={(e) => { setTriggerDelay(Number(e.target.value)); setSuccess(false); }}
            className="border border-[#dfdbd8] rounded-lg px-2.5 py-[7px] outline-none text-sm w-28"
          />
          <span className="text-sm text-gray-400">seconds (default 240)</span>
        </label>

        <label className="flex items-center gap-3">
          <span className="text-sm w-40 shrink-0">Cooldown</span>
          <input
            type="number"
            min={60}
            max={86400}
            value={cooldown}
            onChange={(e) => { setCooldown(Number(e.target.value)); setSuccess(false); }}
            className="border border-[#dfdbd8] rounded-lg px-2.5 py-[7px] outline-none text-sm w-28"
          />
          <span className="text-sm text-gray-400">seconds (default 600)</span>
        </label>
      </div>

      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
      {success && <p className="text-green-600 text-sm mb-3">Saved.</p>}

      <button
        onClick={handleSave}
        disabled={saving}
        className="cursor-pointer font-bold px-6 py-2 rounded text-sm text-white
          border border-[#ff4102] bg-[#ff4102] shadow-md
          hover:bg-white hover:text-[#ff4102] transition duration-300
          disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </section>
  );
}
