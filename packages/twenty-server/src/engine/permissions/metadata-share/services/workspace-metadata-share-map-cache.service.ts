/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type MetadataShareMaps } from 'src/engine/core-modules/metadata-share/types/metadata-share-maps.type';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';

const METADATA_SHARE_ROWS_REQUIREMENT = {
  metadataShare: [
    'metadataName',
    'metadataId',
    'sharedWithUserWorkspaceId',
    'sharedWithRoleId',
  ],
} as const satisfies WorkspaceCacheRowsRequirement;

@Injectable()
@WorkspaceCache('metadataShareMaps', { packingPonderation: 1 })
export class WorkspaceMetadataShareMapCacheService extends WorkspaceCacheProvider<MetadataShareMaps> {
  override readonly rowsRequirement = METADATA_SHARE_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof METADATA_SHARE_ROWS_REQUIREMENT
  >): MetadataShareMaps {
    const metadataIdsByUserWorkspaceIdAndMetadataName: MetadataShareMaps['metadataIdsByUserWorkspaceIdAndMetadataName'] =
      {};
    const metadataIdsByRoleIdAndMetadataName: MetadataShareMaps['metadataIdsByRoleIdAndMetadataName'] =
      {};

    for (const {
      metadataName,
      metadataId,
      sharedWithUserWorkspaceId,
      sharedWithRoleId,
    } of rows.metadataShare) {
      if (isDefined(sharedWithUserWorkspaceId)) {
        ((metadataIdsByUserWorkspaceIdAndMetadataName[
          sharedWithUserWorkspaceId
        ] ??= {})[metadataName] ??= []).push(metadataId);
      }

      if (isDefined(sharedWithRoleId)) {
        ((metadataIdsByRoleIdAndMetadataName[sharedWithRoleId] ??= {})[
          metadataName
        ] ??= []).push(metadataId);
      }
    }

    return {
      metadataIdsByUserWorkspaceIdAndMetadataName,
      metadataIdsByRoleIdAndMetadataName,
    };
  }
}
