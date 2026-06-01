import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { FilterQuery } from 'mongoose';
import { firstValueFrom } from 'rxjs';

import { CreateNoteDto } from './dto/create-note.dto';
import {
  UpdateOriginalDto,
  UpsertTranslationDto,
  UpdateNoteStatusDto,
} from './dto/update-note.dto';
import { NotesRepository } from './notes.repository';
import { SettingsService } from './settings/settings.service';
import { AiTranslationService } from './ai-translation/ai-translation.service';
import {
  NoteStatus,
  NoteDocument,
  NoteOriginal,
  NoteTranslation,
  TranslationStatus,
} from './models/note.schema';
import {
  AUTH_SERVICE,
  NOTIFICATIONS_SERVICE,
  UserDto,
} from '@app/common';
import { UserRole } from '@defenders/contracts';

// Maps each Cyrillic character to its Latin equivalent for URL-safe slugs.
const CYRILLIC_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ye',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'yi',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'yu',
  я: 'ya',
};

function transliterate(text: string): string {
  return text
    .toLowerCase()
    .split('')
    .map((c) => CYRILLIC_MAP[c] ?? c)
    .join('');
}

function toSlug(title: string): string {
  return transliterate(title)
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function extractFirstImage(html: string): string | null {
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] ?? null;
}

function sanitizeSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function isAdmin(user: UserDto): boolean {
  return user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN;
}

@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);

  constructor(
    private readonly notesRepository: NotesRepository,
    private readonly settingsService: SettingsService,
    private readonly aiTranslationService: AiTranslationService,
    private readonly configService: ConfigService,
    @Inject(NOTIFICATIONS_SERVICE)
    private readonly notificationsService: ClientProxy,
    @Inject(AUTH_SERVICE)
    private readonly authService: ClientProxy,
  ) {}

  private revalidateWebCache(): void {
    const webUrl = this.configService.getOrThrow<string>('WEB_URL');
    const secret = this.configService.getOrThrow<string>('ISR_SECRET');

    fetch(`${webUrl}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret }),
    }).catch((err: unknown) =>
      this.logger.warn(`revalidate failed: ${String(err)}`),
    );
  }

  // Fire-and-forget: delegates to AiTranslationService which saves result with AI_DRAFT status.
  private runAiTranslation(
    slug: string,
    original: NoteOriginal,
    targetLocale: string,
  ): Promise<void> {
    return this.aiTranslationService.translateNote(
      slug,
      original,
      targetLocale,
    );
  }

  // Creates a new article draft with the Ukrainian original.
  // AUTHOR role or any translator whose locales include 'uk' can create.
  async create(dto: CreateNoteDto, user: UserDto) {
    if (!isAdmin(user)) {
      const userLocales: string[] = Array.isArray(user.locales)
        ? user.locales
        : [];
      const canWriteOriginal =
        user.role === UserRole.AUTHOR || userLocales.includes('uk');
      if (!canWriteOriginal) {
        throw new ForbiddenException(
          'Only authors or translators with Ukrainian locale can create articles',
        );
      }
    }

    const slug = toSlug(dto.title);

    const existing = await this.notesRepository.findOneOrNull({ slug });
    if (existing) {
      throw new ConflictException(`Slug "${slug}" already exists`);
    }

    return this.notesRepository.create({
      slug,
      status: NoteStatus.DRAFT,
      authorId: user._id,
      publishedAt: null,
      coverImage: dto.coverImage ?? extractFirstImage(dto.body) ?? null,
      original: {
        title: dto.title,
        description: dto.description,
        body: dto.body,
      },
      translations: new Map(),
      needsRepublish: false,
    });
  }

  // Public — returns ALL published articles without pagination (used by sitemap.xml).
  findAllPublished(): Promise<NoteDocument[]> {
    return this.notesRepository.findSorted({ status: NoteStatus.PUBLISHED });
  }

  // Public — returns paginated PUBLISHED articles, newest first.
  async findPublished(
    page = 1,
    limit = 20,
  ): Promise<{ data: NoteDocument[]; total: number }> {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.notesRepository.findSorted(
        { status: NoteStatus.PUBLISHED },
        { skip, limit },
      ),
      this.notesRepository.count({ status: NoteStatus.PUBLISHED }),
    ]);
    return { data, total };
  }

  // Public — returns a single published article by slug.
  findOnePublished(slug: string) {
    return this.notesRepository.findOne({ slug, status: NoteStatus.PUBLISHED });
  }

  // Returns paginated articles filtered by role + optional status / translation filters.
  //   ADMIN / SUPER_ADMIN — all articles (SA also sees drafts)
  //   AUTHOR              — own articles (all statuses)
  //   TRANSLATOR          — articles in REVIEW / PUBLISHED restricted to their locales
  async findAll(
    user: UserDto,
    opts: {
      page: number;
      limit: number;
      status?: string;
      translation?: string;
    },
  ): Promise<{ data: NoteDocument[]; total: number }> {
    const { page, limit, status, translation } = opts;
    const filter: FilterQuery<NoteDocument> = {};

    // Role-based base filter
    if (user.role === UserRole.SUPER_ADMIN) {
      // no restriction
    } else if (user.role === UserRole.ADMIN) {
      filter.status = { $in: [NoteStatus.REVIEW, NoteStatus.PUBLISHED] };
    } else if (user.role === UserRole.AUTHOR) {
      filter.authorId = user._id;
    } else if (user.role === UserRole.TRANSLATOR) {
      if (!user.locales?.length) return { data: [], total: 0 };
      filter.status = { $in: [NoteStatus.REVIEW, NoteStatus.PUBLISHED] };
    } else {
      throw new ForbiddenException();
    }

    // Status filter (intersect with role-allowed statuses)
    if (status && this.isValidNoteStatus(status)) {
      if (
        (user.role === UserRole.ADMIN || user.role === UserRole.TRANSLATOR) &&
        status === NoteStatus.DRAFT
      ) {
        return { data: [], total: 0 };
      }
      filter.status = status as NoteStatus;
    }

    // Translation filter — match notes that have at least one translation
    // with the requested status (scoped to translator's locales if applicable).
    if (translation && this.isValidTranslationStatus(translation)) {
      if (user.role === UserRole.TRANSLATOR) {
        const locales = (user.locales ?? []).filter((l) => l !== 'uk');
        if (!locales.length) return { data: [], total: 0 };
        filter.$or = locales.map((l) => ({
          [`translations.${l}.status`]: translation,
        }));
      } else {
        // ADMIN / SUPER_ADMIN: any non-uk locale
        filter.$expr = {
          $gt: [
            {
              $size: {
                $filter: {
                  input: {
                    $objectToArray: { $ifNull: ['$translations', {}] },
                  },
                  as: 't',
                  cond: {
                    $and: [
                      { $ne: ['$$t.k', 'uk'] },
                      { $eq: ['$$t.v.status', translation] },
                    ],
                  },
                },
              },
            },
            0,
          ],
        };
      }
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.notesRepository.findSorted(filter, { skip, limit }),
      this.notesRepository.count(filter),
    ]);
    return { data, total };
  }

  private isValidNoteStatus(s: string): s is NoteStatus {
    return Object.values(NoteStatus).includes(s as NoteStatus);
  }

  private isValidTranslationStatus(s: string): s is TranslationStatus {
    return Object.values(TranslationStatus).includes(s as TranslationStatus);
  }

  // Returns a single article by slug for the admin panel.
  async findOne(slug: string, user: UserDto) {
    if (user.role === UserRole.SUPER_ADMIN)
      return this.notesRepository.findOne({ slug });
    if (user.role === UserRole.ADMIN)
      return this.notesRepository.findOne({
        slug,
        status: { $in: [NoteStatus.REVIEW, NoteStatus.PUBLISHED] },
      });
    if (user.role === UserRole.AUTHOR)
      return this.notesRepository.findOne({ slug, authorId: user._id });
    if (user.role === UserRole.TRANSLATOR) {
      if (!user.locales?.length) throw new ForbiddenException();
      return this.notesRepository.findOne({
        slug,
        status: { $in: [NoteStatus.REVIEW, NoteStatus.PUBLISHED] },
      });
    }
    throw new ForbiddenException();
  }

  // Updates the Ukrainian original content.
  // Only the article's author or admin can edit the original.
  async updateOriginal(slug: string, dto: UpdateOriginalDto, user: UserDto) {
    const note = await this.notesRepository.findOne({ slug });

    if (!isAdmin(user) && note.authorId !== user._id) {
      throw new ForbiddenException('Only the author can edit the original');
    }

    const isPublished = note.status === NoteStatus.PUBLISHED;

    const updated = await this.notesRepository.findandUpdate(
      { slug },
      {
        $set: {
          original: {
            title: dto.title,
            description: dto.description,
            body: dto.body,
          },
          coverImage:
            dto.coverImage ?? extractFirstImage(dto.body) ?? note.coverImage,
          ...(isPublished && { needsRepublish: true }),
        },
      },
    );

    if (isPublished) {
      this.revalidateWebCache();
    }

    return updated;
  }

  // Adds or updates a translation for a specific locale.
  // TRANSLATOR can only edit locales assigned to them.
  // Admin save is auto-APPROVED; translator save resets to DRAFT.
  // Slug is updated from en.title for better western audience URLs.
  async upsertTranslation(
    slug: string,
    dto: UpsertTranslationDto,
    user: UserDto,
  ) {
    if (!isAdmin(user)) {
      const userLocales: string[] = Array.isArray(user.locales)
        ? user.locales
        : [];
      if (!userLocales.includes(dto.locale)) {
        throw new ForbiddenException(
          'You do not have permission to translate this locale',
        );
      }
    }

    const note = await this.notesRepository.findOne({ slug });

    if (!isAdmin(user)) {
      const existing = (
        note.translations as unknown as Record<
          string,
          NoteTranslation | undefined
        >
      )[dto.locale];
      if (existing?.status === TranslationStatus.APPROVED) {
        throw new ForbiddenException(
          'This translation is approved. Ask an admin to request a correction.',
        );
      }
    }

    const newSlug = dto.locale === 'en' ? sanitizeSlug(dto.title) : slug;

    if (newSlug !== slug) {
      const slugConflict = await this.notesRepository.findOneOrNull({
        slug: newSlug,
      });
      if (slugConflict) {
        throw new ConflictException(
          'An article with this English title already exists',
        );
      }
    }

    const status = isAdmin(user)
      ? TranslationStatus.APPROVED
      : TranslationStatus.DRAFT;

    return this.notesRepository.findandUpdate(
      { slug },
      {
        $set: {
          slug: newSlug,
          [`translations.${dto.locale}`]: {
            title: dto.title,
            description: dto.description,
            body: dto.body,
            translatedBy: user._id,
            status,
          },
        },
      },
    );
  }

  // Translator submits a translation for admin review.
  // Changes translation status DRAFT → PENDING_REVIEW.
  // Notifies all users subscribed to 'publication_ready' (admins).
  async submitTranslationForReview(
    slug: string,
    locale: string,
    user: UserDto,
  ) {
    const note = await this.notesRepository.findOne({ slug });

    if (!isAdmin(user)) {
      const userLocales: string[] = Array.isArray(user.locales)
        ? user.locales
        : [];
      if (!userLocales.includes(locale)) {
        throw new ForbiddenException(
          'You do not have permission to submit this locale for review',
        );
      }
    }

    const translation = (
      note.translations as unknown as Record<
        string,
        NoteTranslation | undefined
      >
    )[locale];
    if (!translation) {
      throw new BadRequestException(`No ${locale} translation exists yet`);
    }

    const updated = await this.notesRepository.findandUpdate(
      { slug },
      {
        $set: {
          [`translations.${locale}.status`]: TranslationStatus.PENDING_REVIEW,
        },
      },
    );

    const emails = await firstValueFrom(
      this.authService.send<string[]>('get_admin_emails', {}),
    );
    if (emails.length > 0) {
      const wasCorrection =
        translation.status === TranslationStatus.DRAFT &&
        translation.translatedBy !== null;
      this.notificationsService.emit(
        wasCorrection
          ? 'note.translation_correction_submitted'
          : 'note.translation_submitted',
        { slug, locale, title: note.original.title, emails },
      );
    }

    return updated;
  }

  // Translator revokes a translation review — PENDING_REVIEW → DRAFT.
  async revokeTranslationReview(slug: string, locale: string, user: UserDto) {
    const note = await this.notesRepository.findOne({ slug });

    if (!isAdmin(user)) {
      const userLocales: string[] = Array.isArray(user.locales)
        ? user.locales
        : [];
      if (!userLocales.includes(locale)) {
        throw new ForbiddenException(
          'You do not have permission to revoke this locale',
        );
      }
    }

    const translation = (
      note.translations as unknown as Record<
        string,
        NoteTranslation | undefined
      >
    )[locale];
    if (
      !translation ||
      translation.status !== TranslationStatus.PENDING_REVIEW
    ) {
      throw new BadRequestException(
        `Translation for ${locale} is not pending review`,
      );
    }

    return this.notesRepository.findandUpdate(
      { slug },
      {
        $set: {
          [`translations.${locale}.status`]: TranslationStatus.DRAFT,
        },
      },
    );
  }

  // Admin approves a translation — PENDING_REVIEW → APPROVED.
  // Notifies users subscribed to 'publication_ready'.
  async approveTranslation(slug: string, locale: string, user: UserDto) {
    if (!isAdmin(user)) throw new ForbiddenException();

    const note = await this.notesRepository.findOne({ slug });
    const translation = (
      note.translations as unknown as Record<
        string,
        NoteTranslation | undefined
      >
    )[locale];
    if (!translation) {
      throw new BadRequestException(`No ${locale} translation exists yet`);
    }

    const newSlug = locale === 'en' ? sanitizeSlug(translation.title) : slug;

    if (newSlug !== slug) {
      const conflict = await this.notesRepository.findOneOrNull({
        slug: newSlug,
      });
      if (conflict) {
        throw new ConflictException(
          'An article with this English title already exists',
        );
      }
    }

    const updated = await this.notesRepository.findandUpdate(
      { slug },
      {
        $set: {
          slug: newSlug,
          [`translations.${locale}.status`]: TranslationStatus.APPROVED,
          ...(note.status === NoteStatus.PUBLISHED && { needsRepublish: true }),
        },
      },
    );

    if (note.status === NoteStatus.PUBLISHED) {
      this.revalidateWebCache();
    }

    return updated;
  }

  // Admin requests a correction on an approved translation — APPROVED → DRAFT.
  // Notifies the translator who submitted the translation.
  async requestTranslationCorrection(
    slug: string,
    locale: string,
    user: UserDto,
  ) {
    if (!isAdmin(user)) throw new ForbiddenException();

    const note = await this.notesRepository.findOne({ slug });
    const translation = (
      note.translations as unknown as Record<
        string,
        NoteTranslation | undefined
      >
    )[locale];
    if (!translation) {
      throw new BadRequestException(`No ${locale} translation exists yet`);
    }
    if (translation.status !== TranslationStatus.APPROVED) {
      throw new BadRequestException(
        `Translation for ${locale} is not approved`,
      );
    }

    const updated = await this.notesRepository.findandUpdate(
      { slug },
      {
        $set: { [`translations.${locale}.status`]: TranslationStatus.DRAFT },
      },
    );

    if (translation.translatedBy) {
      const emails = await firstValueFrom(
        this.authService.send<string[]>('get_user_emails_by_ids', {
          ids: [translation.translatedBy],
        }),
      );
      if (emails.length > 0) {
        this.notificationsService.emit(
          'note.translation_correction_requested',
          {
            slug,
            locale,
            title: note.original.title,
            emails,
          },
        );
      }
    }

    return updated;
  }

  // Moves an article through the editorial workflow.
  //
  // AUTHOR can:   DRAFT → REVIEW (own articles only)
  // ADMIN can:    any transition
  //
  // REVIEW → PUBLISHED requires an approved (or at least draft) EN translation.
  // Admin can publish with AI draft (status: DRAFT) — forced publish without translator approval.
  async updateStatus(slug: string, dto: UpdateNoteStatusDto, user: UserDto) {
    const note = await this.notesRepository.findOne({ slug });

    if (!isAdmin(user)) {
      if (note.authorId !== user._id) {
        throw new ForbiddenException();
      }
      // Author can send draft to review or revoke review back to draft
      const allowed =
        (note.status === NoteStatus.DRAFT &&
          dto.status === NoteStatus.REVIEW) ||
        (note.status === NoteStatus.REVIEW && dto.status === NoteStatus.DRAFT);
      if (!allowed) {
        throw new ForbiddenException();
      }
    }

    if (dto.status === NoteStatus.PUBLISHED) {
      if (!(note.translations as unknown as Record<string, unknown>)['en']) {
        throw new UnprocessableEntityException(
          'Cannot publish without an English translation',
        );
      }
      if (!note.coverImage) {
        throw new UnprocessableEntityException(
          'Cannot publish without a cover image',
        );
      }
    }

    const publishedAt =
      dto.status === NoteStatus.PUBLISHED
        ? new Date()
        : dto.status === NoteStatus.DRAFT
          ? null
          : note.publishedAt;

    const updated = await this.notesRepository.findandUpdate(
      { slug },
      {
        $set: {
          status: dto.status,
          publishedAt,
          ...(dto.status === NoteStatus.PUBLISHED && { needsRepublish: false }),
        },
      },
    );

    if (
      dto.status === NoteStatus.PUBLISHED ||
      note.status === NoteStatus.PUBLISHED
    ) {
      this.revalidateWebCache();
    }

    // When sent to review OR published directly (skipping review) — trigger AI translation.
    // Skip if transitioning from REVIEW→PUBLISHED: translations were already triggered at REVIEW.
    if (dto.status === NoteStatus.REVIEW) {
      const adminEmails = await firstValueFrom(
        this.authService.send<string[]>('get_admin_emails', {}),
      );
      if (adminEmails.length > 0) {
        this.notificationsService.emit('note.sent_to_review', {
          slug,
          title: note.original.title,
          emails: adminEmails,
        });
      }
    }

    // Trigger AI translation when entering REVIEW or when published directly (skipping REVIEW).
    // Skipped for REVIEW→PUBLISHED: translations were already triggered at REVIEW.
    if (
      dto.status === NoteStatus.REVIEW ||
      (dto.status === NoteStatus.PUBLISHED && note.status !== NoteStatus.REVIEW)
    ) {
      const { supportedLocales } = await this.settingsService.getSettings();
      const existingTranslations = note.translations as unknown as Record<
        string,
        unknown
      >;

      for (const locale of supportedLocales) {
        if (locale === 'uk') continue;

        // Fire-and-forget AI translation for locales without an existing translation
        if (!existingTranslations[locale]) {
          this.runAiTranslation(slug, note.original, locale).catch(
            (err: unknown) =>
              this.logger.error({
                event: 'AI_TRANSLATION_FAILED',
                slug,
                locale,
                err,
              }),
          );
        }

        if (dto.status === NoteStatus.REVIEW) {
          const emails = await firstValueFrom(
            this.authService.send<string[]>('get_translator_emails', {
              locale,
            }),
          );
          if (emails.length > 0) {
            this.notificationsService.emit('note.sent_for_translation', {
              slug,
              locale,
              title: note.original.title,
              emails,
            });
          }
        }
      }
    }

    return updated;
  }

  // Deletes an article.
  // ADMIN — can delete anything.
  // AUTHOR — can only delete own DRAFT articles.
  async remove(slug: string, user: UserDto) {
    const note = await this.notesRepository.findOne({ slug });

    if (!isAdmin(user)) {
      if (note.authorId !== user._id) throw new ForbiddenException();
      if (note.status !== NoteStatus.DRAFT) {
        throw new ForbiddenException('Cannot delete a non-draft article');
      }
    }

    const deleted = await this.notesRepository.findOneAndDelete({ slug });

    if (note.status === NoteStatus.PUBLISHED) {
      this.revalidateWebCache();
    }

    return deleted;
  }
}
