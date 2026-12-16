import { Injectable } from '@nestjs/common';

import { randomUUID } from 'crypto';

import { isNonEmptyString } from '@sniptt/guards';
import { type CookieOptions, type Request, type Response } from 'express';

import {
  OAUTH_FLOW_COOKIE_NAMES,
  OAUTH_FLOW_SECURE_COOKIE_PREFIX,
} from 'src/engine/core-modules/auth/constants/oauth-flow-cookie-names.constant';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { isSecureCookieDeployment } from 'src/engine/core-modules/user-session/utils/is-secure-cookie-deployment.util';
import { readCookieValue } from 'src/engine/core-modules/user-session/utils/read-cookie-value.util';

const FLOW_COOKIE_MAX_AGE_MS = 10 * 60 * 1000;
const MAX_CONCURRENT_FLOWS = 5;
const NONCE_SEPARATOR = '.';

type OAuthFlow = keyof typeof OAUTH_FLOW_COOKIE_NAMES;

@Injectable()
export class OAuthFlowCookieService {
  constructor(private readonly twentyConfigService: TwentyConfigService) {}

  attachBrowserNonce({
    flow,
    request,
    response,
  }: {
    flow: OAuthFlow;
    request: Request;
    response: Response;
  }): string {
    const browserNonce = randomUUID();
    const browserNonces = [
      ...this.readBrowserNonces({ flow, request }),
      browserNonce,
    ].slice(-MAX_CONCURRENT_FLOWS);

    response.cookie(
      this.resolveCookieName(flow),
      browserNonces.join(NONCE_SEPARATOR),
      { ...this.resolveCookieOptions(), maxAge: FLOW_COOKIE_MAX_AGE_MS },
    );

    return browserNonce;
  }

  readBrowserNonces({
    flow,
    request,
  }: {
    flow: OAuthFlow;
    request: Request;
  }): string[] {
    const cookieHeader = request.headers.cookie;
    const cookieValue = isNonEmptyString(cookieHeader)
      ? readCookieValue({
          cookieHeader,
          cookieName: this.resolveCookieName(flow),
        })
      : undefined;

    return cookieValue?.split(NONCE_SEPARATOR).filter(Boolean) ?? [];
  }

  private isSecureDeployment(): boolean {
    return isSecureCookieDeployment({
      serverUrl: this.twentyConfigService.get('SERVER_URL'),
      sameSite: this.twentyConfigService.get('AUTH_COOKIE_SAME_SITE'),
    });
  }

  private resolveCookieName(flow: OAuthFlow): string {
    const cookieName = OAUTH_FLOW_COOKIE_NAMES[flow];

    return this.isSecureDeployment()
      ? `${OAUTH_FLOW_SECURE_COOKIE_PREFIX}${cookieName}`
      : cookieName;
  }

  private resolveCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.isSecureDeployment(),
      sameSite: 'lax',
      path: '/',
    };
  }
}
