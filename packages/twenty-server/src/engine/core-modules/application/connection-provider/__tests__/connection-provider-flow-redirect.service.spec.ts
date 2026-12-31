import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { setupI18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type Response } from 'express';

import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { ConnectionProviderAuthorizationStateService } from 'src/engine/core-modules/application/connection-provider/connection-provider-authorization-state.service';
import { ConnectionProviderFlowCookieService } from 'src/engine/core-modules/application/connection-provider/connection-provider-flow-cookie.service';
import { ConnectionProviderFlowRedirectService } from 'src/engine/core-modules/application/connection-provider/connection-provider-flow-redirect.service';
import { ConnectionProviderException } from 'src/engine/core-modules/application/connection-provider/connection-provider.exception';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

describe('ConnectionProviderFlowRedirectService', () => {
  it('shows the readable message of a failed discovery and still captures the detailed error', async () => {
    const getRedirectErrorUrlAndCaptureExceptions = jest
      .fn()
      .mockReturnValue('https://acme.twenty.com');
    const moduleRef = await Test.createTestingModule({
      providers: [
        ConnectionProviderFlowRedirectService,
        { provide: ConnectionProviderAuthorizationStateService, useValue: {} },
        { provide: ConnectionProviderFlowCookieService, useValue: {} },
        { provide: WorkspaceDomainsService, useValue: {} },
        {
          provide: GuardRedirectService,
          useValue: { getRedirectErrorUrlAndCaptureExceptions },
        },
        { provide: TwentyConfigService, useValue: { get: () => 'app' } },
        {
          provide: I18nService,
          useValue: {
            getI18nInstance: () =>
              setupI18n({ locale: 'en', messages: { en: {} } }),
          },
        },
        { provide: getRepositoryToken(WorkspaceEntity), useValue: {} },
      ],
    }).compile();
    const service = moduleRef.get(ConnectionProviderFlowRedirectService);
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

    expect(getRedirectErrorUrlAndCaptureExceptions).toHaveBeenCalledTimes(1);
    expect(getRedirectErrorUrlAndCaptureExceptions).toHaveBeenCalledWith(
      expect.objectContaining({
        error,
        errorMessage: 'We could not connect to Acme.',
      }),
    );
  });
});
