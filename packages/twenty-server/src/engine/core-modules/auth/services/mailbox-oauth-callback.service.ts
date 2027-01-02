import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type ConnectedAccountProvider,
  SettingsPath,
} from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type ConnectMailboxAccountInput } from 'src/engine/core-modules/auth/services/connect-mailbox-account.service';
import { ConnectedAccountOAuthService } from 'src/engine/core-modules/auth/services/connected-account-oauth.service';
import { TransientTokenService } from 'src/engine/core-modules/auth/token/services/transient-token.service';
import { type APIsOAuthRequest } from 'src/engine/core-modules/auth/types/apis-oauth-request.type';
import { parseRelativeUrl } from 'src/engine/core-modules/domain/domain-server-config/utils/parse-relative-url.util';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { OnboardingService } from 'src/engine/core-modules/onboarding/onboarding.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

@Injectable()
export class MailboxOAuthCallbackService {
  constructor(
    private readonly transientTokenService: TransientTokenService,
    private readonly connectedAccountOAuthService: ConnectedAccountOAuthService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly onboardingService: OnboardingService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly guardRedirectService: GuardRedirectService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async connectAndBuildRedirectUrl({
    user,
    provider,
    connect,
    missingEmailMessage,
    errorPathname,
  }: {
    user: APIsOAuthRequest['user'];
    provider: ConnectedAccountProvider;
    connect: (input: ConnectMailboxAccountInput) => Promise<string>;
    missingEmailMessage?: string;
    errorPathname: string;
  }): Promise<string> {
    let workspace: WorkspaceEntity | null = null;

    try {
      const {
        emails,
        accessToken,
        refreshToken,
        transientToken,
        redirectLocation,
        calendarVisibility,
        messageVisibility,
        skipMessageChannelConfiguration,
      } = user;

      const { workspaceMemberId, userId, workspaceId } =
        await this.transientTokenService.verifyTransientToken(transientToken);

      if (!workspaceId) {
        throw new AuthException(
          'Workspace not found',
          AuthExceptionCode.WORKSPACE_NOT_FOUND,
        );
      }

      workspace = await this.workspaceRepository.findOneBy({
        id: workspaceId,
      });

      const userWorkspace =
        await this.connectedAccountOAuthService.verifyUserCanConnectAccount({
          userId,
          workspaceId,
        });

      if (isDefined(missingEmailMessage) && emails.length === 0) {
        throw new AuthException(
          missingEmailMessage,
          AuthExceptionCode.USER_NOT_FOUND,
        );
      }

      const handle = emails[0].value.toLowerCase();

      await this.connectedAccountOAuthService.verifyMailboxIsNotConnectedByAnotherMemberOrThrow(
        {
          handle,
          provider,
          userWorkspaceId: userWorkspace.id,
          workspaceId,
        },
      );

      const connectedAccountId = await connect({
        handle,
        userId,
        workspaceMemberId,
        workspaceId,
        accessToken,
        refreshToken,
        calendarVisibility,
        messageVisibility,
        skipMessageChannelConfiguration,
      });

      await this.onboardingService.completeOnboardingConnectAccountStep({
        userId,
        workspaceId,
      });

      if (!workspace) {
        throw new AuthException(
          'Workspace not found',
          AuthExceptionCode.WORKSPACE_NOT_FOUND,
        );
      }

      const { pathname, searchParams, hash } = parseRelativeUrl(
        redirectLocation ||
          getSettingsPath(SettingsPath.AppPreferencesAccountConfiguration, {
            connectedAccountId,
          }),
      );

      const url = this.workspaceDomainsService.buildWorkspaceURL({
        workspace,
        pathname,
        searchParams,
        hash,
      });

      return url.toString();
    } catch (error) {
      return this.guardRedirectService.getRedirectErrorUrlAndCaptureExceptions({
        error,
        workspace: workspace ?? {
          subdomain: this.twentyConfigService.get('DEFAULT_SUBDOMAIN'),
          customDomain: null,
        },
        pathname: errorPathname,
      });
    }
  }
}
