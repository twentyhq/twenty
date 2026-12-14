import { type ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { isDefined } from 'twenty-shared/utils';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { ConnectedAccountOAuthFlowService } from 'src/engine/core-modules/auth/services/connected-account-oauth-flow.service';
import { GoogleAPIsOauthExchangeCodeForTokenStrategy } from 'src/engine/core-modules/auth/strategies/google-apis-oauth-exchange-code-for-token.auth.strategy';
import { TransientTokenService } from 'src/engine/core-modules/auth/token/services/transient-token.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

@Injectable()
export class GoogleAPIsOauthExchangeCodeForTokenGuard extends AuthGuard(
  'google-apis',
) {
  constructor(
    private readonly guardRedirectService: GuardRedirectService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly transientTokenService: TransientTokenService,
    private readonly connectedAccountOAuthFlowService: ConnectedAccountOAuthFlowService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext) {
    let workspace: WorkspaceEntity | null = null;

    try {
      const request = context.switchToHttp().getRequest();

      if (
        !this.twentyConfigService.get('MESSAGING_PROVIDER_GMAIL_ENABLED') &&
        !this.twentyConfigService.get('CALENDAR_PROVIDER_GOOGLE_ENABLED')
      ) {
        throw new AuthException(
          'Google apis auth is not enabled',
          AuthExceptionCode.GOOGLE_API_AUTH_DISABLED,
        );
      }

      const binding =
        await this.connectedAccountOAuthFlowService.bindCallbackToBrowser(
          request,
        );

      workspace = binding.workspace;

      if (binding.type === 'redirect') {
        context.switchToHttp().getResponse().redirect(binding.url);

        return false;
      }

      await this.transientTokenService.verifyTransientToken(
        binding.state.transientToken,
      );

      new GoogleAPIsOauthExchangeCodeForTokenStrategy(this.twentyConfigService);

      request.apisOAuthState = binding.state;

      return (await super.canActivate(context)) as boolean;
    } catch (err) {
      if (err.status === 401 && isDefined(workspace)) {
        const redirectErrorUrl =
          this.workspaceDomainsService.computeWorkspaceRedirectErrorUrl({
            errorMessage:
              'We cannot connect to your Google account, please try again with more permissions, or a valid account',
            workspace: {
              subdomain: workspace.subdomain,
              customDomain: workspace.customDomain,
              isCustomDomainEnabled: workspace.isCustomDomainEnabled ?? false,
            },
            pathname: '/settings/app-preferences',
          });

        context.switchToHttp().getResponse().redirect(redirectErrorUrl);

        return false;
      }

      this.guardRedirectService.dispatchErrorFromGuard(
        context,
        err,
        isDefined(workspace)
          ? this.workspaceDomainsService.getSubdomainAndCustomDomainFromWorkspaceFallbackOnDefaultSubdomain(
              workspace,
            )
          : this.guardRedirectService.getSubdomainAndCustomDomainFromContext(
              context,
            ),
      );

      return false;
    }
  }
}
