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
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { UserSessionBrowserBindingService } from 'src/engine/core-modules/user-session/services/user-session-browser-binding.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class ConnectedAccountOAuthService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly userSessionBrowserBindingService: UserSessionBrowserBindingService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  // The transient token travels in a link: without this, a member could connect someone else's mailbox to their own account
  async verifyBrowserIsSignedInAsUser({
    request,
    userId,
  }: {
    request: Request;
    userId: string;
  }): Promise<void> {
    const isSignedIn =
      await this.userSessionBrowserBindingService.isBrowserSignedInAs({
        request,
        userId,
      });

    if (!isSignedIn) {
      throw this.buildBrowserNotSignedInException();
    }
  }

  async verifyCallbackBrowserOrFindWorkspaceHostUrl({
    request,
    userId,
    workspaceId,
  }: {
    request: Request;
    userId: string;
    workspaceId: string;
  }): Promise<string | null> {
    const isSignedIn =
      await this.userSessionBrowserBindingService.isBrowserSignedInAs({
        request,
        userId,
      });

    if (isSignedIn) {
      return null;
    }

    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });
    const workspaceHostUrl = isDefined(workspace)
      ? this.workspaceDomainsService.findWorkspaceHostUrl({
          request,
          workspace,
        })
      : null;

    if (!isDefined(workspaceHostUrl)) {
      throw this.buildBrowserNotSignedInException();
    }

    return workspaceHostUrl;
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

  private buildBrowserNotSignedInException() {
    return new AuthException(
      'Account connection must run in a browser signed in as the requesting user',
      AuthExceptionCode.FORBIDDEN_EXCEPTION,
    );
  }
}
