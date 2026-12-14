import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { randomBytes } from 'crypto';

import { isNonEmptyString } from '@sniptt/guards';
import { type Request, type Response } from 'express';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ConnectionProviderFlowCookieService } from 'src/engine/core-modules/application/connection-provider/connection-provider-flow-cookie.service';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type APIsOAuthState } from 'src/engine/core-modules/auth/types/apis-oauth-state.type';
import { resolveAPIsOAuthCallbackBinding } from 'src/engine/core-modules/auth/utils/resolve-apis-oauth-callback-binding.util';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserSessionBrowserBindingService } from 'src/engine/core-modules/user-session/services/user-session-browser-binding.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

const FLOW_STATE_TTL_MS = 10 * 60 * 1000;

const buildFlowStateCacheKey = (stateReference: string): string =>
  `connected-account-oauth-state:${stateReference}`;

type CallbackBinding =
  | { type: 'bound'; state: APIsOAuthState; workspace: WorkspaceEntity }
  | { type: 'redirect'; url: string; workspace: WorkspaceEntity };

@Injectable()
export class ConnectedAccountOAuthFlowService {
  constructor(
    private readonly userSessionBrowserBindingService: UserSessionBrowserBindingService,
    private readonly flowCookieService: ConnectionProviderFlowCookieService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
    @InjectCacheStorage(CacheStorageNamespace.EngineAuthSession)
    private readonly cacheStorage: CacheStorageService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async startFlow({
    request,
    response,
    userId,
    state,
  }: {
    request: Request;
    response: Response;
    userId: string;
    state: Omit<APIsOAuthState, 'browserNonce'>;
  }): Promise<string> {
    const isSignedIn =
      await this.userSessionBrowserBindingService.isBrowserSignedInAs({
        request,
        userId,
      });

    if (!isSignedIn) {
      throw new AuthException(
        'Account connection must start in a browser signed in as the requesting user',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    const stateReference = randomBytes(32).toString('base64url');

    await this.cacheStorage.set<APIsOAuthState>(
      buildFlowStateCacheKey(stateReference),
      {
        ...state,
        browserNonce: this.flowCookieService.attachBrowserNonce({
          request,
          response,
        }),
      },
      FLOW_STATE_TTL_MS,
    );

    return stateReference;
  }

  async bindCallbackToBrowser(request: Request): Promise<CallbackBinding> {
    const stateReference = request.query.state;
    const cacheKey = isNonEmptyString(stateReference)
      ? buildFlowStateCacheKey(stateReference)
      : null;
    const state = isDefined(cacheKey)
      ? await this.cacheStorage.get<APIsOAuthState>(cacheKey)
      : undefined;

    if (!isDefined(cacheKey) || !isDefined(state)) {
      throw new AuthException(
        'Account connection expired or was already completed, please try again',
        AuthExceptionCode.INVALID_INPUT,
      );
    }

    const workspace = await this.workspaceRepository.findOneBy({
      id: state.workspaceId,
    });

    if (!isDefined(workspace)) {
      throw new AuthException(
        `Workspace ${state.workspaceId} not found`,
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    const serverUrl = this.twentyConfigService.get('SERVER_URL');
    const binding = resolveAPIsOAuthCallbackBinding({
      browserNonces: this.flowCookieService.readBrowserNonces(request),
      expectedBrowserNonce: state.browserNonce,
      requestHost: request.get('host'),
      serverUrl,
      workspaceCallbackUrl: this.workspaceDomainsService.buildWorkspaceURL({
        workspace,
        pathname: request.path,
        searchParams: Object.fromEntries(
          new URL(request.originalUrl, serverUrl).searchParams,
        ),
      }),
    });

    if (binding.type === 'redirect') {
      return { type: 'redirect', url: binding.url, workspace };
    }

    if (binding.type === 'refused') {
      throw new AuthException(
        'Account connection must finish in the browser that started it',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    const isClaimed = await this.cacheStorage.setIfAbsent(
      `${cacheKey}:consumed`,
      true,
      FLOW_STATE_TTL_MS,
    );

    if (!isClaimed) {
      throw new AuthException(
        'Account connection expired or was already completed, please try again',
        AuthExceptionCode.INVALID_INPUT,
      );
    }

    return { type: 'bound', state, workspace };
  }
}
