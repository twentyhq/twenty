import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { In, IsNull, Repository } from 'typeorm';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { RoleTargetService } from 'src/engine/metadata-modules/role-target/services/role-target.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { validateFlatRoleTargetRoleIsEntitled } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-role-target-role-is-entitled.util';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';

@Injectable()
export class RoleAssignmentWriteService {
  constructor(
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly roleTargetService: RoleTargetService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly rolePermissionsService: RolePermissionsService,
  ) {}

  public async assignRoleToWorkspaceMember({
    workspaceId,
    workspaceMemberId,
    roleId,
    actingUserWorkspaceId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
    roleId: string;
    actingUserWorkspaceId?: string;
  }): Promise<{
    workspaceMember: FlatWorkspaceMember;
    userWorkspaceId: string;
  }> {
    const workspaceMember = await this.findWorkspaceMemberByIdOrThrow({
      workspaceMemberId,
      workspaceId,
    });

    const userWorkspace = await this.userWorkspaceRepository.findOne({
      where: {
        userId: workspaceMember.userId,
        workspaceId,
      },
    });

    if (!isDefined(userWorkspace)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.USER_WORKSPACE_NOT_FOUND,
        PermissionsExceptionCode.USER_WORKSPACE_NOT_FOUND,
      );
    }

    // Before role validation so a self-assignment reports the self-role error even for an unknown role
    this.validateNotSelfAssignmentOrThrow({
      userWorkspaceIds: [userWorkspace.id],
      actingUserWorkspaceId,
    });

    const { flatRoleTargetMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleTargetMaps',
      ]);

    if (
      findFlatRoleTargetFromForeignKey({
        flatRoleTargetMaps,
        targetMetadataForeignKey: 'userWorkspaceId',
        targetId: userWorkspace.id,
      })?.roleId === roleId
    ) {
      return { workspaceMember, userWorkspaceId: userWorkspace.id };
    }

    await this.assertRoleAssignableToUsersOrThrow({ roleId, workspaceId });

    await this.assignRoleToUserWorkspaces({
      workspaceId,
      userWorkspaceIds: [userWorkspace.id],
      roleId,
      actingUserWorkspaceId,
    });

    return { workspaceMember, userWorkspaceId: userWorkspace.id };
  }

  public async assignRoleToUserWorkspaces({
    workspaceId,
    userWorkspaceIds,
    roleId,
    actingUserWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceIds: string[];
    roleId: string;
    actingUserWorkspaceId?: string;
  }): Promise<void> {
    if (userWorkspaceIds.length === 0) {
      return;
    }

    this.validateNotSelfAssignmentOrThrow({
      userWorkspaceIds,
      actingUserWorkspaceId,
    });

    const userWorkspaceIdsToAssign =
      await this.validateAssignRoleInputsAndGetUserWorkspaceIdsToAssign({
        userWorkspaceIds,
        workspaceId,
        roleId,
      });

    if (userWorkspaceIdsToAssign.length === 0) {
      return;
    }

    await this.roleTargetService.createMany({
      createRoleTargetInputs: userWorkspaceIdsToAssign.map(
        (userWorkspaceId) => ({
          roleId,
          targetId: userWorkspaceId,
          targetMetadataForeignKey: 'userWorkspaceId' as const,
        }),
      ),
      workspaceId,
    });
  }

  public async assertRoleAssignableToUsersOrThrow({
    roleId,
    workspaceId,
  }: {
    roleId: string;
    workspaceId: string;
  }): Promise<void> {
    const { flatRoleMaps, billingEntitlements } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'billingEntitlements',
      ]);

    const role = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(role)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_NOT_FOUND,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
      );
    }

    if (!role.canBeAssignedToUsers) {
      throw new PermissionsException(
        PermissionsExceptionMessage.ROLE_CANNOT_BE_ASSIGNED_TO_USERS,
        PermissionsExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_USERS,
      );
    }

    const entitlementError = validateFlatRoleTargetRoleIsEntitled({
      flatRole: role,
      flatRoleTarget: { agentUniversalIdentifier: null },
      billingEntitlements,
      buildOptions: { isSystemBuild: false },
    });

    if (isDefined(entitlementError)) {
      throw new PermissionsException(
        entitlementError.message,
        PermissionsExceptionCode.CUSTOM_ROLES_NOT_ENTITLED,
        { userFriendlyMessage: entitlementError.userFriendlyMessage },
      );
    }
  }

  private validateNotSelfAssignmentOrThrow({
    userWorkspaceIds,
    actingUserWorkspaceId,
  }: {
    userWorkspaceIds: string[];
    actingUserWorkspaceId?: string;
  }): void {
    if (
      isDefined(actingUserWorkspaceId) &&
      userWorkspaceIds.includes(actingUserWorkspaceId)
    ) {
      throw new PermissionsException(
        PermissionsExceptionMessage.CANNOT_UPDATE_SELF_ROLE,
        PermissionsExceptionCode.CANNOT_UPDATE_SELF_ROLE,
        {
          userFriendlyMessage: msg`You cannot change your own role. Please ask another administrator to update your role.`,
        },
      );
    }
  }

  private async findWorkspaceMemberByIdOrThrow({
    workspaceMemberId,
    workspaceId,
  }: {
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<FlatWorkspaceMember> {
    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);
    const workspaceMember = flatWorkspaceMemberMaps.byId[workspaceMemberId];

    if (!isDefined(workspaceMember) || isDefined(workspaceMember.deletedAt)) {
      throw new PermissionsException(
        'Workspace member not found',
        PermissionsExceptionCode.WORKSPACE_MEMBER_NOT_FOUND,
      );
    }

    return workspaceMember;
  }

  private async validateAssignRoleInputsAndGetUserWorkspaceIdsToAssign({
    userWorkspaceIds,
    workspaceId,
    roleId,
  }: {
    userWorkspaceIds: string[];
    workspaceId: string;
    roleId: string;
  }): Promise<string[]> {
    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: {
        id: In(userWorkspaceIds),
      },
    });

    const foundUserWorkspaceIds = new Set(
      userWorkspaces.map((userWorkspace) => userWorkspace.id),
    );

    const missingUserWorkspaceIds = userWorkspaceIds.filter(
      (id) => !foundUserWorkspaceIds.has(id),
    );

    if (missingUserWorkspaceIds.length > 0) {
      throw new PermissionsException(
        `User workspaces not found: ${missingUserWorkspaceIds.join(', ')}`,
        PermissionsExceptionCode.USER_WORKSPACE_NOT_FOUND,
        {
          userFriendlyMessage: msg`Some workspace memberships could not be found. They may no longer have access to this workspace.`,
        },
      );
    }

    const rolesByUserWorkspaces =
      await this.rolePermissionsService.findRolesByUserWorkspaceIds({
        userWorkspaceIds,
        workspaceId,
      });

    const userWorkspaceIdsToAssign: string[] = [];
    let adminRoleIdToValidate: string | undefined;

    for (const userWorkspaceId of userWorkspaceIds) {
      const currentRole = rolesByUserWorkspaces.get(userWorkspaceId)?.[0];

      if (currentRole?.id === roleId) {
        continue;
      }

      if (
        isDefined(currentRole) &&
        currentRole.universalIdentifier === ADMIN_ROLE_UNIVERSAL_IDENTIFIER
      ) {
        adminRoleIdToValidate = currentRole.id;
      }

      userWorkspaceIdsToAssign.push(userWorkspaceId);
    }

    if (isDefined(adminRoleIdToValidate)) {
      await this.assertAnotherActiveAdminRemainsOrThrow({
        workspaceId,
        adminRoleId: adminRoleIdToValidate,
        leavingUserWorkspaceIds: userWorkspaceIdsToAssign,
      });
    }

    return userWorkspaceIdsToAssign;
  }

  public async assertUserWorkspaceIsNotUniqueAdminOrThrow({
    userWorkspaceId,
    workspaceId,
  }: {
    userWorkspaceId: string;
    workspaceId: string;
  }) {
    const roleOfUserWorkspace = await this.rolePermissionsService
      .findRolesByUserWorkspaceIds({
        userWorkspaceIds: [userWorkspaceId],
        workspaceId,
      })
      .then((roles) => roles.get(userWorkspaceId)?.[0]);

    if (!isDefined(roleOfUserWorkspace)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.NO_ROLE_FOUND_FOR_USER_WORKSPACE,
        PermissionsExceptionCode.NO_ROLE_FOUND_FOR_USER_WORKSPACE,
        {
          userFriendlyMessage: msg`Your role in this workspace could not be found. Please contact your workspace administrator.`,
        },
      );
    }

    if (
      roleOfUserWorkspace.universalIdentifier ===
      ADMIN_ROLE_UNIVERSAL_IDENTIFIER
    ) {
      const adminRole = roleOfUserWorkspace;

      await this.assertAnotherActiveAdminRemainsOrThrow({
        adminRoleId: adminRole.id,
        workspaceId,
        leavingUserWorkspaceIds: [userWorkspaceId],
      });
    }
  }

  private async assertAnotherActiveAdminRemainsOrThrow({
    adminRoleId,
    workspaceId,
    leavingUserWorkspaceIds,
  }: {
    adminRoleId: string;
    workspaceId: string;
    leavingUserWorkspaceIds: string[];
  }) {
    const adminUserWorkspaceIds = await this.findUserWorkspaceIdsWithRole({
      roleId: adminRoleId,
      workspaceId,
    });

    const hasRemainingActiveAdmin = await this.userWorkspaceRepository.existsBy(
      {
        id: In(
          adminUserWorkspaceIds.filter(
            (userWorkspaceId) =>
              !leavingUserWorkspaceIds.includes(userWorkspaceId),
          ),
        ),
        suspendedAt: IsNull(),
      },
    );

    if (!hasRemainingActiveAdmin) {
      throw new PermissionsException(
        PermissionsExceptionMessage.CANNOT_UNASSIGN_LAST_ADMIN,
        PermissionsExceptionCode.CANNOT_UNASSIGN_LAST_ADMIN,
        {
          userFriendlyMessage: msg`You cannot remove the admin role from the last administrator. Please assign another administrator first.`,
        },
      );
    }
  }

  private async findUserWorkspaceIdsWithRole({
    roleId,
    workspaceId,
  }: {
    roleId: string;
    workspaceId: string;
  }): Promise<string[]> {
    const { flatRoleTargetMaps, flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleTargetMaps',
        'flatWorkspaceMemberMaps',
      ]);

    return Object.values(flatRoleTargetMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatRoleTarget) =>
          flatRoleTarget.roleId === roleId &&
          !flatRoleTarget.isSystemSideEffect,
      )
      .map(({ userWorkspaceId }) => userWorkspaceId)
      .filter(isDefined)
      .filter((userWorkspaceId) =>
        isDefined(flatWorkspaceMemberMaps.idByUserWorkspaceId[userWorkspaceId]),
      );
  }
}
