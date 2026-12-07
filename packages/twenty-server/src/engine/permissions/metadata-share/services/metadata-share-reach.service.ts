/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type PrivatableEntityVisibilityPredicate } from 'src/engine/permissions/metadata-permissions/types/privatable-entity-visibility-predicate.type';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class MetadataShareReachService {
  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async buildIsVisibleToCaller({
    workspaceId,
    metadataName,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
  }): Promise<PrivatableEntityVisibilityPredicate> {
    return this.buildPredicateFromSharedMetadataIds(
      await this.findMetadataIdsSharedWithCaller({ workspaceId, metadataName }),
    );
  }

  async buildIsOperableByCaller({
    workspaceId,
    metadataName,
    permissionFlag,
    privatableEntities,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    permissionFlag: PermissionFlagType;
    privatableEntities: (Pick<PrivatableEntity, 'createdByUserWorkspaceId'> & {
      id: string;
    })[];
  }): Promise<PrivatableEntityVisibilityPredicate> {
    return this.buildPredicateFromSharedMetadataIds(
      await this.findMetadataIdsSharedWithCallerGrantingPermissionFlag({
        workspaceId,
        metadataName,
        permissionFlag,
        privatableEntities,
      }),
    );
  }

  private buildPredicateFromSharedMetadataIds(
    metadataIdsSharedWithCaller: ReadonlySet<string>,
  ): PrivatableEntityVisibilityPredicate {
    return (privatableEntity) =>
      isPrivatableEntityVisibleToCaller({ privatableEntity }) ||
      metadataIdsSharedWithCaller.has(privatableEntity.id);
  }

  private async findMetadataIdsSharedWithCaller({
    workspaceId,
    metadataName,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
  }): Promise<ReadonlySet<string>> {
    const authContext = workspaceAuthContextStorage.getStore();

    if (
      !isDefined(authContext) ||
      !isUserAuthContext(authContext) ||
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
        workspaceId,
      ))
    ) {
      return new Set();
    }

    const { metadataShareMaps, userWorkspaceRoleMap } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'metadataShareMaps',
        'userWorkspaceRoleMap',
      ]);

    return new Set([
      ...(metadataShareMaps.metadataIdsByUserWorkspaceIdAndMetadataName[
        authContext.userWorkspaceId
      ]?.[metadataName] ?? []),
      ...(userWorkspaceRoleMap[authContext.userWorkspaceId] ?? []).flatMap(
        (roleId) =>
          metadataShareMaps.metadataIdsByRoleIdAndMetadataName[roleId]?.[
            metadataName
          ] ?? [],
      ),
    ]);
  }

  private async findMetadataIdsSharedWithCallerGrantingPermissionFlag({
    workspaceId,
    metadataName,
    permissionFlag,
    privatableEntities,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    permissionFlag: PermissionFlagType;
    privatableEntities: (Pick<PrivatableEntity, 'createdByUserWorkspaceId'> & {
      id: string;
    })[];
  }): Promise<ReadonlySet<string>> {
    const metadataIdsSharedWithCaller =
      await this.findMetadataIdsSharedWithCaller({
        workspaceId,
        metadataName,
      });

    const sharedEntities = privatableEntities.filter(({ id }) =>
      metadataIdsSharedWithCaller.has(id),
    );

    if (
      sharedEntities.length === 0 ||
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext: workspaceAuthContextStorage.getStore(),
        permissionFlag,
      }))
    ) {
      return new Set();
    }

    const creatorUserWorkspaceIds = [
      ...new Set(
        sharedEntities
          .map(({ createdByUserWorkspaceId }) => createdByUserWorkspaceId)
          .filter(isDefined),
      ),
    ];

    const creatorUserWorkspaceIdsHoldingPermissionFlag = new Set(
      (
        await Promise.all(
          creatorUserWorkspaceIds.map(async (userWorkspaceId) =>
            (await this.settingPermissionsService.userWorkspaceHasPermissionFlag(
              { workspaceId, userWorkspaceId, permissionFlag },
            ))
              ? userWorkspaceId
              : undefined,
          ),
        )
      ).filter(isDefined),
    );

    return new Set(
      sharedEntities
        .filter(
          ({ createdByUserWorkspaceId }) =>
            isDefined(createdByUserWorkspaceId) &&
            creatorUserWorkspaceIdsHoldingPermissionFlag.has(
              createdByUserWorkspaceId,
            ),
        )
        .map(({ id }) => id),
    );
  }
}
