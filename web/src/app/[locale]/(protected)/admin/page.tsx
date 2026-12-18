import { Link } from "@/i18n/navigation";

import { serverFetch } from "@/lib/auth/serverFetch";
import { getBaseUrl } from "@/shared/server/getBaseUrl";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { UserRole } from "@contracts/auth";
import type {
  Note,
  NoteStatus,
  PaginatedNotes,
  SiteSettings,
  TranslationStatus,
} from "@contracts/notes";
import { DeleteNoteButton } from "@/components/admin/notes/DeleteNoteButton";
import { NotesFiltersClient as NotesFilters } from "@/components/admin/notes/NotesFiltersClient";
import { Pagination } from "@/components/Pagination";
import { RelativeTime } from "@/components/RelativeTime";
import {
  NOTE_STATUS_BADGE,
  TRANSLATION_STATUS_BADGE,
} from "@/lib/notes/statusLabels";

function TranslationBadges({
  note,
  locales,
}: {
  note: Note;
  locales: string[];
}) {
  if (locales.length === 0) return <span className="text-gray-400">—</span>;

  return (
    <div className="flex flex-wrap gap-1">
      {locales.map((locale) => {
        const t = note.translations[locale];
        const status = t?.status;
        const badge = status ? TRANSLATION_STATUS_BADGE[status] : null;

        return (
          <span key={locale} className="flex items-center gap-1">
            <span className="text-xs text-gray-400 font-mono uppercase">
              {locale}
            </span>
            {badge ? (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${badge.cls}`}
              >
                {badge.label}
              </span>
            ) : (
              <span className="text-xs text-gray-300">—</span>
            )}
          </span>
        );
      })}
    </div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const statusFilter = (params.status ?? "all") as NoteStatus | "all";
  const translationFilter = (params.translation ?? "all") as
    | TranslationStatus
    | "all";
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(params.limit ?? "20", 10) || 20),
  );

  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (statusFilter !== "all") qs.set("status", statusFilter);
  if (translationFilter !== "all") qs.set("translation", translationFilter);

  const baseUrl = await getBaseUrl();
  const [res, settingsRes, user] = await Promise.all([
    serverFetch(`${baseUrl}/api/admin/notes?${qs.toString()}`),
    serverFetch(`${baseUrl}/api/admin/settings/locales`),
    getCurrentUser(),
  ]);
  const { data: notes, total }: PaginatedNotes = res.ok
    ? await res.json()
    : { data: [], total: 0 };
  const settings: SiteSettings = settingsRes.ok
    ? ((await settingsRes.json()) as SiteSettings)
    : {
        knownLocales: [],
        supportedLocales: [],
        toastTriggerDelaySeconds: 240,
        toastCooldownSeconds: 600,
      };

  const supportedLocales = settings.supportedLocales.filter((l) => l !== "uk");

  const isAdmin =
    user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;
  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;
  const isTranslator = user?.role === UserRole.TRANSLATOR;
  const userLocales = (user?.locales ?? []).filter(
    (l) => l !== "uk" && supportedLocales.includes(l),
  );

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Articles</h1>
        <Link
          href="/admin/notes/new"
          className="bg-black text-white px-4 py-2 rounded hover:bg-gray-800 text-sm"
        >
          New article
        </Link>
      </div>

      <NotesFilters
        isSuperAdmin={isSuperAdmin}
        showTranslationFilter={isAdmin || isTranslator}
        currentStatus={statusFilter}
        currentTranslationStatus={translationFilter}
        total={total}
      />

      {notes.length === 0 ? (
        <p className="text-gray-500 mt-4">
          No articles match the selected filters.
        </p>
      ) : (
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b">
              <th className="py-2 pr-4 text-sm font-bold">Title</th>
              <th className="py-2 pr-4 text-sm font-bold">Status</th>
              <th className="py-2 pr-4 text-sm font-bold">Translations</th>
              <th className="py-2 pr-4 text-sm font-bold">Created</th>
              <th className="py-2 pr-4 text-sm font-bold">Updated</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {notes.map((note) => {
              const translationLocales = isAdmin
                ? supportedLocales.filter((l) => l in note.translations)
                : isTranslator
                  ? userLocales
                  : [];

              return (
                <tr key={note._id} className="border-b hover:bg-gray-50">
                  <td className="py-2 pr-4 text-sm">
                    {note.original?.title ?? (
                      <span className="font-mono text-gray-400">
                        {note.slug}
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-4 text-sm">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${NOTE_STATUS_BADGE[note.status].cls}`}
                    >
                      {NOTE_STATUS_BADGE[note.status].label}
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    <TranslationBadges
                      note={note}
                      locales={translationLocales}
                    />
                  </td>
                  <td className="py-2 pr-4 text-sm text-gray-500">
                    <RelativeTime value={note.createdAt} />
                  </td>
                  <td className="py-2 pr-4 text-sm text-gray-500">
                    <RelativeTime value={note.updatedAt} />
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/notes/${note.slug}`}
                        className="text-sm font-bold px-4 py-1.5 rounded
                          border border-accent text-accent
                          hover:bg-accent hover:text-white transition duration-300"
                      >
                        Edit
                      </Link>
                      {isSuperAdmin && (
                        <DeleteNoteButton
                          slug={note.slug}
                          title={note.original?.title ?? note.slug}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {total > 0 && (
        <Pagination page={page} totalPages={totalPages} limit={limit} />
      )}
    </div>
  );
}
