import { Injectable } from '@nestjs/common';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import {
  type FlatEntityMapsCacheKeyName,
  WorkspaceManyOrAllFlatEntityMapsCacheService,
} from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { getHiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/utils/get-hidden-privatable-universal-identifiers.util';
import { getPrivatableFlatEntityMapsKeysToLoad } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-flat-entity-maps-keys-to-load.util';
import { removeHiddenPrivatableMetadataFromFlatEntityMaps } from 'src/engine/permissions/metadata-permissions/utils/remove-hidden-privatable-metadata-from-flat-entity-maps.util';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

@Injectable()
export class CallerVisibleFlatEntityMapsService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async getOrRecompute<TFlatMapsKeys extends FlatEntityMapsCacheKeyName[]>({
    workspaceId,
    flatMapsKeys,
  }: {
    workspaceId: string;
    flatMapsKeys: TFlatMapsKeys;
  }): Promise<Pick<WorkspaceCacheDataMap, TFlatMapsKeys[number]>> {
    const flatEntityMaps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            ...flatMapsKeys,
            ...getPrivatableFlatEntityMapsKeysToLoad(flatMapsKeys),
          ],
        },
      );

    return removeHiddenPrivatableMetadataFromFlatEntityMaps({
      flatEntityMaps,
      hiddenPrivatableUniversalIdentifiers:
        getHiddenPrivatableUniversalIdentifiers({
          flatEntityMaps,
          authContext: workspaceAuthContextStorage.getStore() ?? null,
        }),
    });
  }
}
