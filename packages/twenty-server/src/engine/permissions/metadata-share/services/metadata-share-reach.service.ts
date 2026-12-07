/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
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

  async partitionByVisibilityToCaller<
    TPrivatableEntity extends PrivatableEntity & { id: string },
  >({
    workspaceId,
    metadataName,
    privatableEntities,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    privatableEntities: TPrivatableEntity[];
  }): Promise<{ visible: TPrivatableEntity[]; hidden: TPrivatableEntity[] }> {
    const authContext = workspaceAuthContextStorage.getStore();

    const { reached: visible, unreached: hidden } = this.partitionByReach({
      privatableEntities,
      authContext,
      metadataIdsSharedWithCaller: await this.findMetadataIdsSharedWithCaller({
        workspaceId,
        metadataName,
        authContext,
      }),
    });

    return { visible, hidden };
  }

  async partitionByOperabilityByCaller<
    TPrivatableEntity extends PrivatableEntity & { id: string },
  >({
    workspaceId,
    metadataName,
    permissionFlag,
    privatableEntities,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    permissionFlag: PermissionFlagType;
    privatableEntities: TPrivatableEntity[];
  }): Promise<{
    operable: TPrivatableEntity[];
    inoperable: TPrivatableEntity[];
  }> {
    const authContext = workspaceAuthContextStorage.getStore();

    const metadataIdsSharedWithCaller =
      await this.findMetadataIdsSharedWithCaller({
        workspaceId,
        metadataName,
        authContext,
      });

    const callerCanOperateSharedMetadata =
      metadataIdsSharedWithCaller.size > 0 &&
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag,
      }));

    const { reached: operable, unreached: inoperable } = this.partitionByReach({
      privatableEntities,
      authContext,
      metadataIdsSharedWithCaller: callerCanOperateSharedMetadata
        ? metadataIdsSharedWithCaller
        : new Set(),
    });

    return { operable, inoperable };
  }

  private partitionByReach<
    TPrivatableEntity extends PrivatableEntity & { id: string },
  >({
    privatableEntities,
    authContext,
    metadataIdsSharedWithCaller,
  }: {
    privatableEntities: TPrivatableEntity[];
    authContext: WorkspaceAuthContext | undefined;
    metadataIdsSharedWithCaller: ReadonlySet<string>;
  }): { reached: TPrivatableEntity[]; unreached: TPrivatableEntity[] } {
    const reached: TPrivatableEntity[] = [];
    const unreached: TPrivatableEntity[] = [];

    for (const privatableEntity of privatableEntities) {
      if (
        isPrivatableEntityVisibleToCaller({ privatableEntity, authContext }) ||
        metadataIdsSharedWithCaller.has(privatableEntity.id)
      ) {
        reached.push(privatableEntity);
      } else {
        unreached.push(privatableEntity);
      }
    }

    return { reached, unreached };
  }

  private async findMetadataIdsSharedWithCaller({
    workspaceId,
    metadataName,
    authContext,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ReadonlySet<string>> {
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

    const { metadataShareMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'metadataShareMaps',
      ]);

    return new Set(
      metadataShareMaps.metadataIdsByUserWorkspaceIdAndMetadataName[
        authContext.userWorkspaceId
      ]?.[metadataName] ?? [],
    );
  }
}
