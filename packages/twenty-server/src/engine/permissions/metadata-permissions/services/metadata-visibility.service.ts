import { Injectable } from '@nestjs/common';

import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { READ_PERMISSION_FLAG_BY_PRIVATABLE_METADATA_NAME } from 'src/engine/permissions/metadata-permissions/constants/read-permission-flag-by-privatable-metadata-name.constant';
import { type IsVisibleToCaller } from 'src/engine/permissions/metadata-permissions/types/is-visible-to-caller.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/types/metadata-share-cache-data-maps.type';
import { findUniversalIdentifiersSharedWithCaller } from 'src/engine/permissions/metadata-share/utils/find-universal-identifiers-shared-with-caller.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class MetadataVisibilityService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async buildIsVisibleToCaller({
    workspaceId,
    metadataName,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    metadataName: PrivatableMetadataName;
    authContext?: WorkspaceAuthContext;
  }): Promise<IsVisibleToCaller> {
    const readPermissionFlag =
      READ_PERMISSION_FLAG_BY_PRIVATABLE_METADATA_NAME[metadataName];
    const universalIdentifiersSharedWithCaller = isDefined(readPermissionFlag)
      ? await this.findUniversalIdentifiersSharedWithCaller({
          workspaceId,
          permissionFlag: readPermissionFlag,
          authContext,
        })
      : new Set<string>();

    return (privatableEntity) =>
      isPrivatableEntityVisibleToCaller({
        privatableEntity,
        authContext,
        universalIdentifiersSharedWithCaller,
      });
  }

  async findUniversalIdentifiersSharedWithCaller({
    workspaceId,
    permissionFlag,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    permissionFlag: TwentyPermissionFlag;
    authContext?: WorkspaceAuthContext;
  }): Promise<ReadonlySet<string>> {
    return findUniversalIdentifiersSharedWithCaller({
      permissionFlag,
      authContext,
      metadataShareCacheDataMaps:
        await this.findMetadataShareCacheDataMaps(workspaceId),
    });
  }

  async findVisibleFlatViewById(
    workspaceId: string,
  ): Promise<Map<string, FlatView>> {
    const [{ flatViewMaps }, isVisibleToCaller] = await Promise.all([
      this.workspaceCacheService.getOrRecompute(workspaceId, ['flatViewMaps']),
      this.buildIsVisibleToCaller({ workspaceId, metadataName: 'view' }),
    ]);

    return new Map(
      Object.values(flatViewMaps.byUniversalIdentifier)
        .filter(isDefined)
        .filter(isVisibleToCaller)
        .map((flatView) => [flatView.id, flatView]),
    );
  }

  async buildIsPageLayoutVisibleToCaller({
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<(pageLayoutId: string | null | undefined) => boolean> {
    const [{ flatPageLayoutMaps }, isVisibleToCaller] = await Promise.all([
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatPageLayoutMaps',
      ]),
      this.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'pageLayout',
        authContext,
      }),
    ]);

    return (pageLayoutId) => {
      const flatPageLayout = isDefined(pageLayoutId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: pageLayoutId,
            flatEntityMaps: flatPageLayoutMaps,
          })
        : undefined;

      return !isDefined(flatPageLayout) || isVisibleToCaller(flatPageLayout);
    };
  }

  private async findMetadataShareCacheDataMaps(
    workspaceId: string,
  ): Promise<MetadataShareCacheDataMaps> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (!featureFlagsMap[FeatureFlagKey.IS_METADATA_SHARING_ENABLED]) {
      return { featureFlagsMap };
    }

    return this.workspaceCacheService.getOrRecompute(workspaceId, [
      'featureFlagsMap',
      'sharedItemUniversalIdentifiersByRoleId',
      'roleIdsByTarget',
    ]);
  }
}
