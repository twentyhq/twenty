import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { IsNull, Not, Repository } from 'typeorm';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';
import { UserSessionRevokedReason } from 'src/engine/core-modules/user-session/types/user-session-revoked-reason.type';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { buildMemberSuspensionLockKey } from 'src/engine/core-modules/user-workspace/utils/build-member-suspension-lock-key.util';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { RoleAssignmentWriteService } from 'src/engine/permissions/role-assignment/role-assignment-write.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class UserWorkspaceSuspensionService {
  constructor(
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly roleAssignmentWriteService: RoleAssignmentWriteService,
    private readonly userSessionService: UserSessionService,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
    private readonly cacheLockService: CacheLockService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findSuspendedUserWorkspaces(
    workspaceId: string,
  ): Promise<UserWorkspaceEntity[]> {
    return await this.userWorkspaceRepository.findBy({
      workspaceId,
      suspendedAt: Not(IsNull()),
    });
  }

  async suspendWorkspaceMember({
    workspaceMemberId,
    workspaceId,
    actingUserWorkspaceId,
  }: {
    workspaceMemberId: string;
    workspaceId: string;
    actingUserWorkspaceId?: string;
  }): Promise<UserWorkspaceEntity> {
    const userWorkspace = await this.findUserWorkspaceOfMemberOrThrow({
      workspaceMemberId,
      workspaceId,
    });

    if (userWorkspace.id === actingUserWorkspaceId) {
      throw new PermissionsException(
        PermissionsExceptionMessage.CANNOT_SUSPEND_SELF,
        PermissionsExceptionCode.CANNOT_SUSPEND_SELF,
      );
    }

    if (!isDefined(userWorkspace.suspendedAt)) {
      await this.markAsSuspended(userWorkspace);
    }

    await this.invalidateMembershipCaches(userWorkspace);

    await this.userSessionService.revokeAllSessionsForUser({
      userId: userWorkspace.userId,
      workspaceId,
      reason: UserSessionRevokedReason.MemberSuspended,
    });

    await this.connectedAccountMetadataService.disconnectAllOfUserWorkspace({
      userWorkspaceId: userWorkspace.id,
      workspaceId,
    });

    return await this.userWorkspaceRepository.findOneByOrFail({
      id: userWorkspace.id,
    });
  }

  async reactivateWorkspaceMember({
    workspaceMemberId,
    workspaceId,
  }: {
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<UserWorkspaceEntity> {
    const userWorkspace = await this.findUserWorkspaceOfMemberOrThrow({
      workspaceMemberId,
      workspaceId,
    });

    await this.userWorkspaceRepository.update(
      { id: userWorkspace.id },
      { suspendedAt: null },
    );

    await this.invalidateMembershipCaches(userWorkspace);

    return await this.userWorkspaceRepository.findOneByOrFail({
      id: userWorkspace.id,
    });
  }

  private async markAsSuspended({
    id: userWorkspaceId,
    workspaceId,
  }: Pick<UserWorkspaceEntity, 'id' | 'workspaceId'>): Promise<void> {
    await this.cacheLockService.withLock(async () => {
      await this.assertAnotherActiveAdminRemainsOrThrow({
        userWorkspaceId,
        workspaceId,
      });

      await this.userWorkspaceRepository.update(
        { id: userWorkspaceId, suspendedAt: IsNull() },
        { suspendedAt: new Date() },
      );
    }, buildMemberSuspensionLockKey(workspaceId));
  }

  private async assertAnotherActiveAdminRemainsOrThrow({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<void> {
    try {
      await this.roleAssignmentWriteService.assertUserWorkspaceIsNotUniqueAdminOrThrow(
        { userWorkspaceId, workspaceId },
      );
    } catch (error) {
      if (
        error instanceof PermissionsException &&
        error.code === PermissionsExceptionCode.CANNOT_UNASSIGN_LAST_ADMIN
      ) {
        throw new PermissionsException(
          PermissionsExceptionMessage.CANNOT_SUSPEND_LAST_ADMIN,
          PermissionsExceptionCode.CANNOT_SUSPEND_LAST_ADMIN,
        );
      }

      throw error;
    }
  }

  private async findUserWorkspaceOfMemberOrThrow({
    workspaceMemberId,
    workspaceId,
  }: {
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<UserWorkspaceEntity> {
    const workspaceMember = await this.userWorkspaceService.getWorkspaceMember({
      workspaceMemberId,
      workspaceId,
    });

    if (!isDefined(workspaceMember)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.WORKSPACE_MEMBER_NOT_FOUND,
        PermissionsExceptionCode.WORKSPACE_MEMBER_NOT_FOUND,
      );
    }

    const userWorkspace = await this.userWorkspaceRepository.findOneBy({
      userId: workspaceMember.userId,
      workspaceId,
    });

    if (!isDefined(userWorkspace)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.USER_WORKSPACE_NOT_FOUND,
        PermissionsExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    return userWorkspace;
  }

  private async invalidateMembershipCaches({
    id: userWorkspaceId,
    workspaceId,
  }: Pick<UserWorkspaceEntity, 'id' | 'workspaceId'>): Promise<void> {
    await this.coreEntityCacheService.invalidate(
      'userWorkspaceEntity',
      userWorkspaceId,
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
    ]);
  }
}
