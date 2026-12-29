import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextApplication } from 'src/engine/core-modules/auth/utils/get-auth-context-application.util';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findGrantedApplicationUniversalIdentifier } from 'src/engine/metadata-modules/flat-role-target/utils/find-granted-application-universal-identifier.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class ApplicationGrantRoleEditService {
  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // A grant is a role that also decides what an app can reach, so ROLES alone isn't enough
  async assertCanEditRoleOrThrow({
    workspace,
    authContext,
    roleUniversalIdentifier,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'workspaceCustomApplicationId'>;
    authContext: WorkspaceAuthContext;
    roleUniversalIdentifier: string | undefined;
  }): Promise<void> {
    const grantedApplicationUniversalIdentifier = isDefined(
      roleUniversalIdentifier,
    )
      ? await this.findGrantedApplicationUniversalIdentifier({
          workspace,
          roleUniversalIdentifier,
        })
      : undefined;

    if (!isDefined(grantedApplicationUniversalIdentifier)) {
      return;
    }

    if (
      await this.isActingForApplication({
        authContext,
        applicationUniversalIdentifier: grantedApplicationUniversalIdentifier,
      })
    ) {
      throw new PermissionsException(
        PermissionsExceptionMessage.PERMISSION_DENIED,
        PermissionsExceptionCode.PERMISSION_DENIED,
        {
          userFriendlyMessage: msg`An app can't change its own access. Do it from the app's settings.`,
        },
      );
    }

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

  // What the application started, such as an agent run, carries it as a limit
  private async isActingForApplication({
    authContext,
    applicationUniversalIdentifier,
  }: {
    authContext: WorkspaceAuthContext;
    applicationUniversalIdentifier: string;
  }): Promise<boolean> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatApplicationMaps'],
      );
    const actingApplicationIds = [
      getAuthContextApplication(authContext)?.id,
      ...getAuthContextLimits(authContext).map((limit) =>
        limit.type === 'application' ? limit.applicationId : undefined,
      ),
    ].filter(isDefined);

    return actingApplicationIds.some(
      (applicationId) =>
        flatApplicationMaps.byId[applicationId]?.universalIdentifier ===
        applicationUniversalIdentifier,
    );
  }

  private async findGrantedApplicationUniversalIdentifier({
    workspace,
    roleUniversalIdentifier,
  }: {
    workspace: Pick<WorkspaceEntity, 'id' | 'workspaceCustomApplicationId'>;
    roleUniversalIdentifier: string;
  }): Promise<string | undefined> {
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

    const flatRole = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatRoleMaps,
      universalIdentifier: roleUniversalIdentifier,
    });

    if (
      !isDefined(flatRole) ||
      !flatRole.canBeAssignedToApplications ||
      flatRole.applicationId !== workspace.workspaceCustomApplicationId
    ) {
      return undefined;
    }

    return findGrantedApplicationUniversalIdentifier({
      flatRole,
      flatRoleTargetMaps,
    });
  }
}
