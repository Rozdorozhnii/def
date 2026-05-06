import { Injectable } from '@nestjs/common';

import { SettingsRepository } from './settings.repository';

const SETTINGS_KEY = 'site_settings';

const DEFAULTS = {
  knownLocales: ['en'],
  supportedLocales: ['en'],
  toastTriggerDelaySeconds: 240,
  toastCooldownSeconds: 600,
};

@Injectable()
export class SettingsService {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  async getSettings() {
    const settings = await this.settingsRepository.findOneOrNull({
      key: SETTINGS_KEY,
    });
    if (!settings) return { ...DEFAULTS };
    return {
      // Fall back to supportedLocales for documents created before knownLocales was added
      knownLocales:
        (settings.knownLocales as string[] | undefined) ??
        settings.supportedLocales,
      supportedLocales: settings.supportedLocales,
      toastTriggerDelaySeconds:
        settings.toastTriggerDelaySeconds ?? DEFAULTS.toastTriggerDelaySeconds,
      toastCooldownSeconds:
        settings.toastCooldownSeconds ?? DEFAULTS.toastCooldownSeconds,
    };
  }

  async updateToastSettings(
    toastTriggerDelaySeconds: number,
    toastCooldownSeconds: number,
  ) {
    const existing = await this.settingsRepository.findOneOrNull({
      key: SETTINGS_KEY,
    });
    if (!existing) {
      const d = await this.getSettings();
      return this.settingsRepository.create({
        key: SETTINGS_KEY,
        knownLocales: d.knownLocales,
        supportedLocales: d.supportedLocales,
        toastTriggerDelaySeconds,
        toastCooldownSeconds,
      });
    }
    return this.settingsRepository.findandUpdate(
      { key: SETTINGS_KEY },
      { $set: { toastTriggerDelaySeconds, toastCooldownSeconds } },
    );
  }

  // knownLocales — all locales ever added (persisted even when disabled).
  // supportedLocales — active subset used for AI translation and notifications.
  async updateLocales(knownLocales: string[], supportedLocales: string[]) {
    const existing = await this.settingsRepository.findOneOrNull({
      key: SETTINGS_KEY,
    });
    if (!existing) {
      return this.settingsRepository.create({
        key: SETTINGS_KEY,
        knownLocales,
        supportedLocales,
        toastTriggerDelaySeconds: DEFAULTS.toastTriggerDelaySeconds,
        toastCooldownSeconds: DEFAULTS.toastCooldownSeconds,
      });
    }
    return this.settingsRepository.findandUpdate(
      { key: SETTINGS_KEY },
      { $set: { knownLocales, supportedLocales } },
    );
  }
}
