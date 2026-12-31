import { setupI18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type Response } from 'express';
import { type Repository } from 'typeorm';

import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { type ConnectionProviderAuthorizationStateService } from 'src/engine/core-modules/application/connection-provider/connection-provider-authorization-state.service';
import { type ConnectionProviderFlowCookieService } from 'src/engine/core-modules/application/connection-provider/connection-provider-flow-cookie.service';
import { ConnectionProviderFlowRedirectService } from 'src/engine/core-modules/application/connection-provider/connection-provider-flow-redirect.service';
import { ConnectionProviderException } from 'src/engine/core-modules/application/connection-provider/connection-provider.exception';
import { type WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { type GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { type I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

describe('ConnectionProviderFlowRedirectService', () => {
  it('shows the readable message of a failed discovery and still captures the detailed error', () => {
    const getRedirectErrorUrlAndCaptureExceptions = jest
      .fn()
      .mockReturnValue('https://acme.twenty.com');
    const service = new ConnectionProviderFlowRedirectService(
      {} as ConnectionProviderAuthorizationStateService,
      {} as ConnectionProviderFlowCookieService,
      {} as WorkspaceDomainsService,
      {
        getRedirectErrorUrlAndCaptureExceptions,
      } as unknown as GuardRedirectService,
      { get: () => 'app' } as unknown as TwentyConfigService,
      {
        getI18nInstance: () =>
          setupI18n({ locale: 'en', messages: { en: {} } }),
      } as unknown as I18nService,
      {} as Repository<WorkspaceEntity>,
    );
    const providerName = 'Acme';
    const error = new ConnectionProviderException(
      'HTTP 404: {"error":"raw"}',
      ConnectionProviderExceptionCode.OAUTH_DISCOVERY_FAILED,
      { userFriendlyMessage: msg`We could not connect to ${providerName}.` },
    );

    service.redirectToError({
      res: { redirect: jest.fn() } as unknown as Response,
      error,
      workspace: null,
      redirectLocation: null,
    });

    expect(getRedirectErrorUrlAndCaptureExceptions).toHaveBeenCalledWith(
      expect.objectContaining({
        error,
        errorMessage: 'We could not connect to Acme.',
      }),
    );
  });
});
