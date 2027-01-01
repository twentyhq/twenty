import { Injectable } from '@nestjs/common';

import { ConnectedAccountProvider } from 'twenty-shared/types';

import {
  type ConnectMailboxAccountInput,
  ConnectMailboxAccountService,
} from 'src/engine/core-modules/auth/services/connect-mailbox-account.service';
import { getMicrosoftApisOauthScopes } from 'src/engine/core-modules/auth/utils/get-microsoft-apis-oauth-scopes';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class MicrosoftAPIsService {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly connectMailboxAccountService: ConnectMailboxAccountService,
  ) {}

  async refreshMicrosoftRefreshToken(
    input: ConnectMailboxAccountInput,
  ): Promise<string> {
    return this.connectMailboxAccountService.connectMailboxAccount({
      ...input,
      provider: ConnectedAccountProvider.MICROSOFT,
      scopes: getMicrosoftApisOauthScopes(),
      messaging: {
        isEnabled: this.twentyConfigService.get(
          'MESSAGING_PROVIDER_MICROSOFT_ENABLED',
        ),
        isAvailable: true,
        canReactivateArchived: true,
      },
      calendar: {
        isEnabled: this.twentyConfigService.get(
          'CALENDAR_PROVIDER_MICROSOFT_ENABLED',
        ),
        isAvailable: true,
        canReactivateArchived: true,
      },
      shouldResetChannelsBeforeFetch: false,
    });
  }
}
