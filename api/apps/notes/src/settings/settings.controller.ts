import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  IsArray,
  IsString,
  ArrayNotEmpty,
  IsInt,
  Min,
  Max,
} from 'class-validator';

import { AccessTokenGuard, RolesGuard, Roles} from '@app/common';
import { UserRole } from '@defenders/contracts';
import { SettingsService } from './settings.service';

class UpdateLocalesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  knownLocales: string[];

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  supportedLocales: string[];
}

class UpdateToastSettingsDto {
  @IsInt()
  @Min(30)
  @Max(3600)
  toastTriggerDelaySeconds: number;

  @IsInt()
  @Min(60)
  @Max(86400)
  toastCooldownSeconds: number;
}

@Controller('notes/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // Public — frontend needs to know which locales are available
  @Get()
  getSettings() {
    return this.settingsService.getSettings();
  }

  // Super admin only — manage known and supported translation locales
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @Patch('locales')
  updateLocales(@Body() dto: UpdateLocalesDto) {
    return this.settingsService.updateLocales(
      dto.knownLocales,
      dto.supportedLocales,
    );
  }

  // Super admin only — configure donation impact toast behaviour
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @Patch('toast')
  updateToastSettings(@Body() dto: UpdateToastSettingsDto) {
    return this.settingsService.updateToastSettings(
      dto.toastTriggerDelaySeconds,
      dto.toastCooldownSeconds,
    );
  }
}
