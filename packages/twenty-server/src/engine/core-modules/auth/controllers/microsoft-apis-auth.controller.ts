import {
  Controller,
  Get,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { Response } from 'express';
import {
  ApiPath,
  AppPath,
  ConnectedAccountProvider,
  SettingsPath,
} from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { MicrosoftAPIsOauthExchangeCodeForTokenGuard } from 'src/engine/core-modules/auth/guards/microsoft-apis-oauth-exchange-code-for-token.guard';
import { MicrosoftAPIsOauthRequestCodeGuard } from 'src/engine/core-modules/auth/guards/microsoft-apis-oauth-request-code.guard';
import { ConnectedAccountOAuthService } from 'src/engine/core-modules/auth/services/connected-account-oauth.service';
import { MicrosoftAPIsService } from 'src/engine/core-modules/auth/services/microsoft-apis.service';
import { TransientTokenService } from 'src/engine/core-modules/auth/token/services/transient-token.service';
import { APIsOAuthRequest } from 'src/engine/core-modules/auth/types/apis-oauth-request.type';
import { parseRelativeUrl } from 'src/engine/core-modules/domain/domain-server-config/utils/parse-relative-url.util';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { OnboardingService } from 'src/engine/core-modules/onboarding/onboarding.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';

@Controller(`${ApiPath.Auth}/microsoft-apis`)
@UseFilters(AuthRestApiExceptionFilter)
export class MicrosoftAPIsAuthController {
  constructor(
    private readonly microsoftAPIsService: MicrosoftAPIsService,
    private readonly transientTokenService: TransientTokenService,
    private readonly connectedAccountOAuthService: ConnectedAccountOAuthService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly onboardingService: OnboardingService,
    private readonly guardRedirectService: GuardRedirectService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  @Get()
  @UseGuards(
    MicrosoftAPIsOauthRequestCodeGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async MicrosoftAuth() {
    return;
  }

  @Get('get-access-token')
  @UseGuards(
    MicrosoftAPIsOauthExchangeCodeForTokenGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async MicrosoftAuthGetAccessToken(
    @Req() req: APIsOAuthRequest,
    @Res() res: Response,
  ) {
    let workspace: WorkspaceEntity | null = null;

    try {
      const { user } = req;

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

      if (emails.length === 0) {
        throw new AuthException(
          'No email - Ask your Azure Entra Admin to add you one on top of your User Principal Name',
          AuthExceptionCode.USER_NOT_FOUND,
        );
      }

      const handle = emails[0].value.toLowerCase();

      await this.connectedAccountOAuthService.verifyMailboxIsNotConnectedByAnotherMemberOrThrow(
        {
          handle,
          provider: ConnectedAccountProvider.MICROSOFT,
          userWorkspaceId: userWorkspace.id,
          workspaceId,
        },
      );

      const connectedAccountId =
        await this.microsoftAPIsService.refreshMicrosoftRefreshToken({
          handle,
          userId,
          workspaceMemberId,
          workspaceId: workspaceId,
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

      return res.redirect(url.toString());
    } catch (error) {
      return res.redirect(
        this.guardRedirectService.getRedirectErrorUrlAndCaptureExceptions({
          error,
          workspace: workspace ?? {
            subdomain: this.twentyConfigService.get('DEFAULT_SUBDOMAIN'),
            customDomain: null,
          },
          pathname: AppPath.Verify,
        }),
      );
    }
  }
}
