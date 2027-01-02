import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  type Type,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';

import { Repository } from 'typeorm';

import {
  AuthException,
  type AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { ConnectedAccountOAuthService } from 'src/engine/core-modules/auth/services/connected-account-oauth.service';
import { TransientTokenService } from 'src/engine/core-modules/auth/token/services/transient-token.service';
import { setRequestExtraParams } from 'src/engine/core-modules/auth/utils/google-apis-set-request-extra-params.util';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

export const createApisOauthRequestCodeGuard = ({
  strategyName,
  providerLabel,
  enabledConfigVariables,
  disabledExceptionCode,
  RequestCodeStrategy,
}: {
  strategyName: 'google-apis' | 'microsoft-apis';
  providerLabel: 'Google' | 'Microsoft';
  enabledConfigVariables: (
    | 'MESSAGING_PROVIDER_GMAIL_ENABLED'
    | 'CALENDAR_PROVIDER_GOOGLE_ENABLED'
    | 'MESSAGING_PROVIDER_MICROSOFT_ENABLED'
    | 'CALENDAR_PROVIDER_MICROSOFT_ENABLED'
  )[];
  disabledExceptionCode: keyof typeof AuthExceptionCode;
  RequestCodeStrategy: new (twentyConfigService: TwentyConfigService) => object;
}): Type<CanActivate> => {
  @Injectable()
  class ApisOauthRequestCodeGuard extends AuthGuard(strategyName) {
    constructor(
      private readonly twentyConfigService: TwentyConfigService,
      private readonly transientTokenService: TransientTokenService,
      private readonly connectedAccountOAuthService: ConnectedAccountOAuthService,
      private readonly guardRedirectService: GuardRedirectService,
      @InjectRepository(WorkspaceEntity)
      private readonly workspaceRepository: Repository<WorkspaceEntity>,
      private readonly workspaceDomainsService: WorkspaceDomainsService,
    ) {
      super({
        prompt: 'select_account',
      });
    }

    async canActivate(context: ExecutionContext) {
      let workspace: WorkspaceEntity | null = null;

      try {
        const request = context.switchToHttp().getRequest();

        const { workspaceId, userId } =
          await this.transientTokenService.verifyTransientToken(
            request.query.transientToken,
          );

        workspace = await this.workspaceRepository.findOneBy({
          id: workspaceId,
        });

        setRequestExtraParams(request, {
          transientToken: request.query.transientToken,
          redirectLocation: request.query.redirectLocation,
          calendarVisibility: request.query.calendarVisibility,
          messageVisibility: request.query.messageVisibility,
          skipMessageChannelConfiguration:
            request.query.skipMessageChannelConfiguration,
          loginHint: request.query.loginHint,
          userId: userId,
          workspaceId: workspaceId,
        });

        if (
          !enabledConfigVariables.some((configVariable) =>
            this.twentyConfigService.get(configVariable),
          )
        ) {
          throw new AuthException(
            `${providerLabel} apis auth is not enabled`,
            disabledExceptionCode,
          );
        }

        await this.connectedAccountOAuthService.verifyUserCanConnectAccount({
          userId,
          workspaceId,
        });

        await this.connectedAccountOAuthService.verifyBrowserIsSignedInAsUser({
          request,
          userId,
        });

        new RequestCodeStrategy(this.twentyConfigService);

        return (await super.canActivate(context)) as boolean;
      } catch (err) {
        this.guardRedirectService.dispatchErrorFromGuard(
          context,
          err,
          this.workspaceDomainsService.getSubdomainAndCustomDomainFromWorkspaceFallbackOnDefaultSubdomain(
            workspace,
          ),
        );

        return false;
      }
    }
  }

  return ApisOauthRequestCodeGuard;
};
