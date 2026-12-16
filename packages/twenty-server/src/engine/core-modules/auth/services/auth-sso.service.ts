import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type Request, type Response } from 'express';
import { isDefined, isNonEmptyString, parseJson } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { OAuthFlowCookieService } from 'src/engine/core-modules/auth/services/oauth-flow-cookie.service';
import { type SocialSsoState } from 'src/engine/core-modules/auth/types/social-sso-state.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

const MOVED_TO_CALLBACK_HOST_SEARCH_PARAM = 'movedToCallbackHost';

@Injectable()
export class AuthSsoService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly oauthFlowCookieService: OAuthFlowCookieService,
  ) {}

  verifySignInReturnOrPrepareStart({
    request,
    response,
    callbackUrl,
  }: {
    request: Request;
    response: Response;
    callbackUrl: string;
  }): string | null {
    if (isDefined(request.query.code)) {
      this.verifySignInStartedInBrowser(request);

      return null;
    }

    if (isDefined(request.query.error)) {
      return null;
    }

    const shouldStartHere =
      request.get('host') === new URL(callbackUrl).host ||
      request.query[MOVED_TO_CALLBACK_HOST_SEARCH_PARAM] === 'true';

    if (!shouldStartHere) {
      const callbackHostUrl = new URL(callbackUrl);

      callbackHostUrl.pathname = request.path;
      callbackHostUrl.search = new URL(request.originalUrl, callbackUrl).search;
      callbackHostUrl.searchParams.set(
        MOVED_TO_CALLBACK_HOST_SEARCH_PARAM,
        'true',
      );

      return callbackHostUrl.toString();
    }

    request.params.browserNonce =
      this.oauthFlowCookieService.attachBrowserNonce({
        flow: 'signIn',
        request,
        response,
      });

    return null;
  }

  private verifySignInStartedInBrowser(request: Request): void {
    const state = isNonEmptyString(request.query.state)
      ? parseJson<SocialSsoState>(request.query.state)
      : null;
    const browserNonces = this.oauthFlowCookieService.readBrowserNonces({
      flow: 'signIn',
      request,
    });

    if (
      !isNonEmptyString(state?.browserNonce) ||
      !browserNonces.includes(state.browserNonce)
    ) {
      throw new AuthException(
        'Sign-in expired or was started in another browser. Please try again.',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }
  }

  private getAuthProviderColumnNameByProvider(authProvider: AuthProviderEnum) {
    if (authProvider === AuthProviderEnum.Google) {
      return 'isGoogleAuthEnabled';
    }

    if (authProvider === AuthProviderEnum.Microsoft) {
      return 'isMicrosoftAuthEnabled';
    }

    if (authProvider === AuthProviderEnum.Password) {
      return 'isPasswordAuthEnabled';
    }

    throw new Error(`${authProvider} is not a valid auth provider.`);
  }

  async findWorkspaceFromWorkspaceIdOrAuthProvider(
    { authProvider, email }: { authProvider: AuthProviderEnum; email: string },
    workspaceId?: string,
  ) {
    if (
      this.twentyConfigService.get('IS_MULTIWORKSPACE_ENABLED') &&
      !workspaceId
    ) {
      // Multi-workspace enable mode but on non workspace url.
      // so get the first workspace with the current auth method enable
      const workspace = await this.workspaceRepository.findOne({
        where: {
          [this.getAuthProviderColumnNameByProvider(authProvider)]: true,
          workspaceUsers: {
            user: {
              email,
            },
          },
        },
        relations: [
          'workspaceUsers',
          'workspaceUsers.user',
          'approvedAccessDomains',
        ],
      });

      return workspace ?? undefined;
    }

    if (!isNonEmptyString(workspaceId)) {
      throw new AuthException(
        'A workspace id is required to find the sign-in workspace',
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    return await this.workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: ['approvedAccessDomains'],
    });
  }
}
