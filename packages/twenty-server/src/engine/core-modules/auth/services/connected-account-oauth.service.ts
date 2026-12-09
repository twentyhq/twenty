import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { PermissionFlagType } from 'twenty-shared/constants';
import { type ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IsNull, Repository } from 'typeorm';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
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
  ) {}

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
  }

  async verifyMailboxIsNotConnectedByAnotherMemberOrThrow({
    handle,
    provider,
    userId,
    workspaceId,
  }: {
    handle: string;
    provider: ConnectedAccountProvider;
    userId: string;
    workspaceId: string;
  }) {
    const userWorkspace = await this.userWorkspaceRepository.findOneBy({
      userId,
      workspaceId,
    });

    const activeConnectedAccounts = await this.connectedAccountRepository.find({
      where: { handle, provider, workspaceId, archivedAt: IsNull() },
    });

    const isConnectedByCurrentMember = activeConnectedAccounts.some(
      (connectedAccount) =>
        connectedAccount.userWorkspaceId === userWorkspace?.id,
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

    const ownerName = [
      ownerUserWorkspace?.user.firstName,
      ownerUserWorkspace?.user.lastName,
    ]
      .filter(isNonEmptyString)
      .join(' ');

    if (!isNonEmptyString(ownerName)) {
      throw new AuthException(
        `${handle} is already connected by another workspace member`,
        AuthExceptionCode.MAILBOX_CONNECTED_BY_ANOTHER_MEMBER,
      );
    }

    throw new AuthException(
      `${handle} is already connected by ${ownerName}. Ask them to reconnect it from Settings > Accounts.`,
      AuthExceptionCode.MAILBOX_CONNECTED_BY_ANOTHER_MEMBER,
      {
        userFriendlyMessage: msg`${handle} is already connected by ${ownerName}. Ask them to reconnect it from Settings > Accounts.`,
      },
    );
  }
}
