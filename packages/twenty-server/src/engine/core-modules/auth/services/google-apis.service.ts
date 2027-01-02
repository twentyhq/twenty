import { Injectable } from '@nestjs/common';

import { ConnectedAccountProvider } from 'twenty-shared/types';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import {
  type ConnectMailboxAccountInput,
  ConnectMailboxAccountService,
} from 'src/engine/core-modules/auth/services/connect-mailbox-account.service';
import { GoogleApiScopesService } from 'src/engine/core-modules/auth/services/google-apis-scopes';
import { GoogleApisServiceAvailabilityService } from 'src/engine/core-modules/auth/services/google-apis-service-availability.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class GoogleAPIsService {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly connectMailboxAccountService: ConnectMailboxAccountService,
    private readonly googleApiScopesService: GoogleApiScopesService,
    private readonly googleApisServiceAvailabilityService: GoogleApisServiceAvailabilityService,
  ) {}

  async refreshGoogleRefreshToken(
    input: ConnectMailboxAccountInput,
  ): Promise<string> {
    const { scopes, isValid } =
      await this.googleApiScopesService.getScopesFromGoogleAccessTokenAndCheckIfExpectedScopesArePresent(
        input.accessToken,
      );

    if (!isValid) {
      throw new AuthException(
        'Unable to connect: Please ensure all permissions are granted',
        AuthExceptionCode.INSUFFICIENT_SCOPES,
      );
    }

    const { isMessagingAvailable, isCalendarAvailable } =
      await this.googleApisServiceAvailabilityService.checkServicesAvailability(
        input.accessToken,
      );

    if (!isMessagingAvailable && !isCalendarAvailable) {
      throw new AuthException(
        'Unable to connect: Your Google account does not have access to Gmail or Calendar. Please contact your workspace administrator.',
        AuthExceptionCode.INSUFFICIENT_SCOPES,
      );
    }

    const isMessagingEnabled = this.twentyConfigService.get(
      'MESSAGING_PROVIDER_GMAIL_ENABLED',
    );
    const isCalendarEnabled = this.twentyConfigService.get(
      'CALENDAR_PROVIDER_GOOGLE_ENABLED',
    );

    return this.connectMailboxAccountService.connectMailboxAccount({
      ...input,
      provider: ConnectedAccountProvider.GOOGLE,
      scopes,
      messaging: {
        isEnabled: isMessagingEnabled,
        isAvailable: isMessagingAvailable,
        canReactivateArchived: isMessagingEnabled && isMessagingAvailable,
      },
      calendar: {
        isEnabled: isCalendarEnabled,
        isAvailable: isCalendarAvailable,
        canReactivateArchived: isCalendarEnabled && isCalendarAvailable,
      },
      shouldResetChannelsBeforeFetch: true,
    });
  }
}
