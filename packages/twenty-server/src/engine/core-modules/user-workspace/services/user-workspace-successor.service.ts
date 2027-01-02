import { msg } from '@lingui/core/macro';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { IsNull, Not, Repository } from 'typeorm';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';

@Injectable()
export class UserWorkspaceSuccessorService {
  constructor(
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
    private readonly rolePermissionsService: RolePermissionsService,
  ) {}

  async findSuccessorUserWorkspace({
    removedUserWorkspace,
    actingUserWorkspaceId,
  }: {
    removedUserWorkspace: Pick<UserWorkspaceEntity, 'id' | 'workspaceId'>;
    actingUserWorkspaceId?: string;
  }): Promise<UserWorkspaceEntity | undefined> {
    const otherUserWorkspaces = await this.userWorkspaceRepository.find({
      where: {
        workspaceId: removedUserWorkspace.workspaceId,
        id: Not(removedUserWorkspace.id),
        suspendedAt: IsNull(),
      },
      order: { createdAt: 'ASC' },
    });

    if (otherUserWorkspaces.length === 0) {
      return undefined;
    }

    const rolesByUserWorkspaceId =
      await this.rolePermissionsService.findRolesByUserWorkspaceIds({
        userWorkspaceIds: otherUserWorkspaces.map(
          (otherUserWorkspace) => otherUserWorkspace.id,
        ),
        workspaceId: removedUserWorkspace.workspaceId,
      });

    const adminUserWorkspaces = otherUserWorkspaces.filter(
      (otherUserWorkspace) =>
        rolesByUserWorkspaceId
          .get(otherUserWorkspace.id)
          ?.some(
            (role) =>
              role.universalIdentifier === ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
          ),
    );

    return (
      adminUserWorkspaces.find(
        (adminUserWorkspace) => adminUserWorkspace.id === actingUserWorkspaceId,
      ) ?? adminUserWorkspaces[0]
    );
  }

  async findSuccessorUserWorkspaceOrThrow(
    args: Parameters<
      UserWorkspaceSuccessorService['findSuccessorUserWorkspace']
    >[0],
  ): Promise<UserWorkspaceEntity> {
    const successorUserWorkspace = await this.findSuccessorUserWorkspace(args);

    if (!isDefined(successorUserWorkspace)) {
      throw new PermissionsException(
        PermissionsExceptionMessage.NO_ADMIN_TO_TAKE_OVER_REMOVED_MEMBER,
        PermissionsExceptionCode.CANNOT_DELETE_LAST_ADMIN_USER,
        {
          userFriendlyMessage: msg`This member cannot be removed: no admin is left to take over their connected accounts, private views and workflows.`,
        },
      );
    }

    return successorUserWorkspace;
  }
}
