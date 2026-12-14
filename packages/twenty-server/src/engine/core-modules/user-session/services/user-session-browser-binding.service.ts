import { Injectable } from '@nestjs/common';

import { type Request } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { UserSessionCookieService } from 'src/engine/core-modules/user-session/services/user-session-cookie.service';
import { UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';
import { isSessionSignedInAsUser } from 'src/engine/core-modules/user-session/utils/is-session-signed-in-as-user.util';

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
    const session = isDefined(sessionToken)
      ? await this.userSessionService.resolveSession(sessionToken)
      : null;

    return isSessionSignedInAsUser({
      sessionUserId: session?.payload.userId,
      userId,
    });
  }
}
