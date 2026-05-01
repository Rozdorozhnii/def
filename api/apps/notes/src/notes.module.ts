import { Module } from '@nestjs/common';
import * as Joi from 'joi';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { NotesService } from './notes.service';
import { NotesController } from './notes.controller';
import { AiTranslationService } from './ai-translation/ai-translation.service';
import { SettingsService } from './settings/settings.service';
import { SettingsController } from './settings/settings.controller';
import { SettingsRepository } from './settings/settings.repository';
import {
  DatabaseModule,
  LoggerModule,
  AUTH_SERVICE,
  NOTIFICATIONS_SERVICE,
} from '@app/common';
import { NotesRepository } from './notes.repository';
import { NoteDocument, NoteSchema } from './models/note.schema';
import { SettingsDocument, SettingsSchema } from './models/settings.schema';

@Module({
  imports: [
    DatabaseModule,
    DatabaseModule.forFeature([
      { name: NoteDocument.name, schema: NoteSchema },
      { name: SettingsDocument.name, schema: SettingsSchema },
    ]),
    LoggerModule,
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        MONGODB_URI: Joi.string().required(),
        PORT: Joi.number().required(),
        AUTH_HOST: Joi.string().required(),
        AUTH_PORT: Joi.number().required(),
        NOTIFICATIONS_HOST: Joi.string().required(),
        NOTIFICATIONS_PORT: Joi.number().required(),
        WEB_URL: Joi.string().required(),
        ISR_SECRET: Joi.string().required(),
      }),
    }),
    ClientsModule.registerAsync([
      {
        name: AUTH_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.getOrThrow<string>('AUTH_HOST'),
            port: configService.getOrThrow<number>('AUTH_PORT'),
          },
        }),
        inject: [ConfigService],
      },
      {
        name: NOTIFICATIONS_SERVICE,
        useFactory: (configService: ConfigService) => ({
          transport: Transport.TCP,
          options: {
            host: configService.getOrThrow<string>('NOTIFICATIONS_HOST'),
            port: configService.getOrThrow<number>('NOTIFICATIONS_PORT'),
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [SettingsController, NotesController],
  providers: [
    NotesService,
    NotesRepository,
    SettingsService,
    SettingsRepository,
    AiTranslationService,
  ],
})
export class NotesModule {}
