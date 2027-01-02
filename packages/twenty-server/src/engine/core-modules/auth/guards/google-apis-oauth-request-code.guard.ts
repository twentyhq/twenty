import { Injectable } from '@nestjs/common';

import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { createApisOauthRequestCodeGuard } from 'src/engine/core-modules/auth/guards/create-apis-oauth-request-code.guard';
import { GoogleAPIsOauthRequestCodeStrategy } from 'src/engine/core-modules/auth/strategies/google-apis-oauth-request-code.auth.strategy';

@Injectable()
export class GoogleAPIsOauthRequestCodeGuard extends createApisOauthRequestCodeGuard(
  {
    strategyName: 'google-apis',
    providerLabel: 'Google',
    enabledConfigVariables: [
      'MESSAGING_PROVIDER_GMAIL_ENABLED',
      'CALENDAR_PROVIDER_GOOGLE_ENABLED',
    ],
    disabledExceptionCode: AuthExceptionCode.GOOGLE_API_AUTH_DISABLED,
    RequestCodeStrategy: GoogleAPIsOauthRequestCodeStrategy,
  },
) {}
