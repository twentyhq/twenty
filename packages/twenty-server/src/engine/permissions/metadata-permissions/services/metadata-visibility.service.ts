import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type IsVisibleToCaller } from 'src/engine/permissions/metadata-permissions/types/is-visible-to-caller.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import {
  findUniversalIdentifiersSharedWithCaller,
  type MetadataShareCacheDataMaps,
} from 'src/engine/permissions/metadata-share/utils/find-universal-identifiers-shared-with-caller.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type CallerAccessArgs = {
  workspaceId: string;
  metadataName: PrivatableMetadataName;
  authContext?: WorkspaceAuthContext;
};

@Injectable()
export class MetadataVisibilityService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  buildIsVisibleToCaller(args: CallerAccessArgs): Promise<IsVisibleToCaller> {
    return this.buildIsAccessibleToCaller({ ...args, operationType: 'read' });
  }

  buildIsEditableByCaller(args: CallerAccessArgs): Promise<IsVisibleToCaller> {
    return this.buildIsAccessibleToCaller({ ...args, operationType: 'update' });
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

  private async buildIsAccessibleToCaller({
    workspaceId,
    metadataName,
    operationType,
    authContext = workspaceAuthContextStorage.getStore(),
  }: CallerAccessArgs & {
    operationType: 'read' | 'update';
  }): Promise<IsVisibleToCaller> {
    const universalIdentifiersSharedWithCaller =
      findUniversalIdentifiersSharedWithCaller({
        metadataName,
        operationType,
        authContext,
        metadataShareCacheDataMaps:
          await this.findMetadataShareCacheDataMaps(workspaceId),
      });

    return (privatableEntity) =>
      isPrivatableEntityVisibleToCaller({
        privatableEntity,
        authContext,
        universalIdentifiersSharedWithCaller,
      });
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
      'flatMetadataShareMaps',
      'roleIdsByTarget',
    ]);
  }
}
