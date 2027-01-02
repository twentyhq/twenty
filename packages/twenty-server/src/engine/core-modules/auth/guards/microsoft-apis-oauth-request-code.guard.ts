import { Injectable } from '@nestjs/common';

import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { createApisOauthRequestCodeGuard } from 'src/engine/core-modules/auth/guards/create-apis-oauth-request-code.guard';
import { MicrosoftAPIsOauthRequestCodeStrategy } from 'src/engine/core-modules/auth/strategies/microsoft-apis-oauth-request-code.auth.strategy';

@Injectable()
export class MicrosoftAPIsOauthRequestCodeGuard extends createApisOauthRequestCodeGuard(
  {
    strategyName: 'microsoft-apis',
    providerLabel: 'Microsoft',
    enabledConfigVariables: [
      'MESSAGING_PROVIDER_MICROSOFT_ENABLED',
      'CALENDAR_PROVIDER_MICROSOFT_ENABLED',
    ],
    disabledExceptionCode: AuthExceptionCode.MICROSOFT_API_AUTH_DISABLED,
    RequestCodeStrategy: MicrosoftAPIsOauthRequestCodeStrategy,
  },
) {}
