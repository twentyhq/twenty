import { Injectable } from '@nestjs/common';

import { type Request } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { UserSessionCookieService } from 'src/engine/core-modules/user-session/services/user-session-cookie.service';
import { UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';

@Injectable()
export class UserSessionBrowserBindingService {
  constructor(
    private readonly userSessionCookieService: UserSessionCookieService,
    private readonly userSessionService: UserSessionService,
  ) {}

  async isBrowserSignedInAs({
    request,
    userId,
  }: {
    request: Request;
    userId: string;
  }): Promise<boolean> {
    const sessionToken =
      this.userSessionCookieService.extractSessionTokenFromRequest(request);

    if (!isDefined(sessionToken)) {
      return false;
    }

    try {
      const session =
        await this.userSessionService.resolveSession(sessionToken);

      return session.payload.userId === userId;
    } catch (error) {
      if (error instanceof AuthException) {
        return false;
      }

      throw error;
    }
  }
}
