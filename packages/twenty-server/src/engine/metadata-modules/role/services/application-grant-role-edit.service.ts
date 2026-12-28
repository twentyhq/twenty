import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_LIFECYCLE_LOCK_OPTIONS } from 'src/engine/core-modules/application/application-install/constants/application-lifecycle-lock-options.constant';
import { buildApplicationLifecycleLockKey } from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-lock-key.util';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class ApplicationGrantRoleEditService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly cacheLockService: CacheLockService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async findGrantedApplication({
    workspace,
    role,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'workspaceCustomApplicationId'>;
    role: { id: string } | { universalIdentifier: string };
  }): Promise<ApplicationEntity | undefined> {
    // With the flag off, the validators refuse every grant edit on their own
    if (
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
        workspace.id,
      ))
    ) {
      return undefined;
    }

    const { flatRoleMaps, flatRoleTargetMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: workspace.id,
          flatMapsKeys: ['flatRoleMaps', 'flatRoleTargetMaps'],
        },
      );

    const universalIdentifier =
      'id' in role
        ? flatRoleMaps.universalIdentifierById[role.id]
        : role.universalIdentifier;
    const flatRole = isDefined(universalIdentifier)
      ? flatRoleMaps.byUniversalIdentifier[universalIdentifier]
      : undefined;

    if (
      !isDefined(flatRole) ||
      !flatRole.canBeAssignedToApplications ||
      flatRole.applicationId !== workspace.workspaceCustomApplicationId
    ) {
      return undefined;
    }

    const grantedApplicationId = Object.values(
      flatRoleTargetMaps.byUniversalIdentifier,
    ).find(
      (flatRoleTarget) =>
        flatRoleTarget?.roleUniversalIdentifier ===
          flatRole.universalIdentifier &&
        isDefined(flatRoleTarget.targetApplicationId),
    )?.targetApplicationId;

    return isDefined(grantedApplicationId)
      ? this.applicationService.findOneApplicationOrThrow({
          id: grantedApplicationId,
          workspaceId: workspace.id,
        })
      : undefined;
  }

  // A grant is a role that also decides what an app can reach, so ROLES alone isn't enough
  async assertCanEditApplicationGrant(
    authContext: WorkspaceAuthContext,
  ): Promise<void> {
    const hasApplicationsPermission =
      await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.APPLICATIONS,
      });

    if (!hasApplicationsPermission) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`You need the Applications permission to change what an app can access.`,
        },
      );
    }
  }

  // The same lock as install, upgrade and approve, which also write the grant
  async withApplicationLock<TResult>({
    workspaceId,
    application: { universalIdentifier },
    edit,
  }: {
    workspaceId: string;
    application: Pick<ApplicationEntity, 'universalIdentifier'>;
    edit: () => Promise<TResult>;
  }): Promise<TResult> {
    return this.cacheLockService.withLock(
      edit,
      buildApplicationLifecycleLockKey({ workspaceId, universalIdentifier }),
      APPLICATION_LIFECYCLE_LOCK_OPTIONS,
    );
  }
}
