/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { type CurrentUserWorkspacePermissions } from 'src/engine/permissions/types/current-user-workspace-permissions.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class UserWorkspacePermissionsReadService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findCurrentUserWorkspacePermissions({
    workspace,
    userWorkspaceId,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'activationStatus'>;
    userWorkspaceId: string;
  }): Promise<CurrentUserWorkspacePermissions> {
    if (
      [
        WorkspaceActivationStatus.PENDING_CREATION,
        WorkspaceActivationStatus.ONGOING_CREATION,
      ].includes(workspace.activationStatus)
    ) {
      return {
        ...this.settingPermissionsService.getDefaultUserWorkspacePermissions(),
        objectMetadataIdsWithReadableRecords: new Set(),
      };
    }

    const principals =
      await this.principalPermissionsReadService.resolveUserWorkspacePermissionsPrincipalsOrThrow(
        { workspaceId: workspace.id, userWorkspaceId },
      );

    const { permissionFlags, recordsPermissions } =
      await this.settingPermissionsService.getUserWorkspacePermissions({
        workspaceId: workspace.id,
        userWorkspaceId,
      });
    const sharedPermissionFlags = await this.findPermissionFlagsSharedWith({
      workspaceId: workspace.id,
      userWorkspaceId,
    });

    return {
      // A member who can act on one shared item needs the pages of its type
      permissionFlags: {
        ...permissionFlags,
        ...Object.fromEntries(
          sharedPermissionFlags.map((permissionFlag) => [permissionFlag, true]),
        ),
      },
      recordsPermissions,
      objectMetadataIdsWithReadableRecords:
        await this.recordPermissionsReadService.findObjectMetadataIdsWithReadableRecords(
          { principals },
        ),
    };
  }

  private async findPermissionFlagsSharedWith({
    workspaceId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<TwentyPermissionFlag[]> {
    const {
      featureFlagsMap,
      roleIdsByTarget,
      sharedItemUniversalIdentifiersByRoleId,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'featureFlagsMap',
      'roleIdsByTarget',
      'sharedItemUniversalIdentifiersByRoleId',
    ]);

    if (!featureFlagsMap[FeatureFlagKey.IS_METADATA_SHARING_ENABLED]) {
      return [];
    }

    return (roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? [])
      .flatMap((roleId) =>
        Object.keys(sharedItemUniversalIdentifiersByRoleId[roleId] ?? {}),
      )
      .map((permissionFlagUniversalIdentifier) =>
        TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER.get(
          permissionFlagUniversalIdentifier,
        ),
      )
      .filter(isDefined);
  }
}
