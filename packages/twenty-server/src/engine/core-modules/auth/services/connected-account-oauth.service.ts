import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type Request } from 'express';
import { PermissionFlagType } from 'twenty-shared/constants';
import { type ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IsNull, Repository } from 'typeorm';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { TransientTokenService } from 'src/engine/core-modules/auth/token/services/transient-token.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserSessionBrowserBindingService } from 'src/engine/core-modules/user-session/services/user-session-browser-binding.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class ConnectedAccountOAuthService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    private readonly userSessionBrowserBindingService: UserSessionBrowserBindingService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly transientTokenService: TransientTokenService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async bindCallbackToBrowserOrGetWorkspaceHostUrl({
    request,
    transientToken,
  }: {
    request: Request;
    transientToken: string;
  }): Promise<string | null> {
    const { userId, workspaceId } =
      await this.transientTokenService.verifyTransientToken(transientToken);

    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });

    if (!isDefined(workspace)) {
      throw new AuthException(
        `Workspace ${workspaceId} not found`,
        AuthExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    const workspaceHostCallbackUrl = await this.findWorkspaceHostCallbackUrl({
      request,
      userId,
      workspace,
    });

    if (isDefined(workspaceHostCallbackUrl)) {
      return workspaceHostCallbackUrl;
    }

    await this.verifyBrowserSignedInAsOrThrow({ request, userId });

    return null;
  }

  async verifyBrowserSignedInAsOrThrow({
    request,
    userId,
  }: {
    request: Request;
    userId: string;
  }) {
    const isBrowserSignedInAsUser =
      await this.userSessionBrowserBindingService.isBrowserSignedInAs({
        request,
        userId,
      });

    if (!isBrowserSignedInAsUser) {
      throw new AuthException(
        'Account connection must happen in a browser signed in as the requesting user',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }
  }

  private async findWorkspaceHostCallbackUrl({
    request,
    userId,
    workspace,
  }: {
    request: Request;
    userId: string;
    workspace: WorkspaceEntity;
  }): Promise<string | null> {
    const serverHost = new URL(this.twentyConfigService.get('SERVER_URL')).host;

    if (
      request.get('host') !== serverHost ||
      (await this.userSessionBrowserBindingService.isBrowserSignedInAs({
        request,
        userId,
      }))
    ) {
      return null;
    }

    const workspaceCallbackUrl = this.workspaceDomainsService.buildWorkspaceURL(
      {
        workspace,
        pathname: request.path,
        searchParams: Object.fromEntries(
          new URL(request.originalUrl, `http://${serverHost}`).searchParams,
        ),
      },
    );

    return workspaceCallbackUrl.host === serverHost
      ? null
      : workspaceCallbackUrl.toString();
  }

  async verifyUserCanConnectAccount({
    userId,
    workspaceId,
  }: {
    userId: string;
    workspaceId: string;
  }) {
    if (!isNonEmptyString(userId) || !isNonEmptyString(workspaceId)) {
      throw new AuthException(
        'Transient token is missing user or workspace information',
        AuthExceptionCode.INVALID_INPUT,
      );
    }

    const userWorkspace = await this.userWorkspaceRepository.findOneBy({
      userId,
      workspaceId,
    });

    if (!isDefined(userWorkspace)) {
      throw new AuthException(
        'User workspace not found',
        AuthExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    const canConnectAccount =
      await this.settingPermissionsService.userWorkspaceHasPermissionFlag({
        workspaceId,
        userWorkspaceId: userWorkspace.id,
        permissionFlag: PermissionFlagType.CONNECTED_ACCOUNTS,
      });

    if (!canConnectAccount) {
      throw new AuthException(
        'You do not have permission to connect accounts',
        AuthExceptionCode.FORBIDDEN_EXCEPTION,
      );
    }

    return userWorkspace;
  }

  async verifyMailboxIsNotConnectedByAnotherMemberOrThrow({
    handle,
    provider,
    userWorkspaceId,
    workspaceId,
  }: {
    handle: string;
    provider: ConnectedAccountProvider;
    userWorkspaceId: string;
    workspaceId: string;
  }) {
    const activeConnectedAccounts = await this.connectedAccountRepository.find({
      where: { handle, provider, workspaceId, archivedAt: IsNull() },
    });

    const isConnectedByCurrentMember = activeConnectedAccounts.some(
      (connectedAccount) =>
        connectedAccount.userWorkspaceId === userWorkspaceId,
    );

    if (isConnectedByCurrentMember) {
      return;
    }

    const connectedAccountOfAnotherMember = activeConnectedAccounts[0];

    if (!isDefined(connectedAccountOfAnotherMember)) {
      return;
    }

    const ownerUserWorkspace = await this.userWorkspaceRepository.findOne({
      where: { id: connectedAccountOfAnotherMember.userWorkspaceId },
      relations: { user: true },
    });

    if (!isDefined(ownerUserWorkspace)) {
      return;
    }

    const { firstName, lastName, email } = ownerUserWorkspace.user;
    const ownerFullName = [firstName, lastName]
      .filter(isNonEmptyString)
      .join(' ');
    const ownerName = isNonEmptyString(ownerFullName) ? ownerFullName : email;

    throw new AuthException(
      `${handle} is already connected by ${ownerName}. Ask them to reconnect it from Settings > Accounts.`,
      AuthExceptionCode.MAILBOX_CONNECTED_BY_ANOTHER_MEMBER,
      {
        userFriendlyMessage: msg`${handle} is already connected by ${ownerName}. Ask them to reconnect it from Settings > Accounts.`,
      },
    );
  }
}
