import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
import { Request } from 'express';

import { AUTH_SERVICE } from '../constants/services';
import { UserDto } from '../dto';

interface RequestWithUser extends Request {
  user?: UserDto;
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  private readonly logger = new Logger(AccessTokenGuard.name);

  constructor(
    @Inject(AUTH_SERVICE)
    private readonly authClient: ClientProxy,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();

    const accessToken: string | undefined = (
      req.cookies as { Authentication?: string }
    )?.Authentication;

    if (!accessToken) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      const user = await lastValueFrom(
        this.authClient
          .send<UserDto>('authenticate', { accessToken })
          .pipe(
            timeout(
              this.configService.get<number>('AUTH_GUARD_TIMEOUT') ?? 3000,
            ),
          ),
      );

      if (!user) {
        throw new UnauthorizedException();
      }

      req.user = user;

      return true;
    } catch (err) {
      this.logger.warn(
        `guard failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new UnauthorizedException();
    }
  }
}
