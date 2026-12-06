/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { assertUnreachable } from 'twenty-shared/utils';

import { MetadataSharePrincipalType } from 'src/engine/core-modules/metadata-share/enums/metadata-share-principal-type.enum';
import { type MetadataShareMaps } from 'src/engine/core-modules/metadata-share/types/metadata-share-maps.type';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';

const METADATA_SHARE_ROWS_REQUIREMENT = {
  metadataShare: ['metadataName', 'entityId', 'principalType', 'principalId'],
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
    const entityIdsByUserWorkspaceIdAndMetadataName: MetadataShareMaps['entityIdsByUserWorkspaceIdAndMetadataName'] =
      {};

    for (const {
      metadataName,
      entityId,
      principalType,
      principalId,
    } of rows.metadataShare) {
      switch (principalType) {
        case MetadataSharePrincipalType.USER_WORKSPACE: {
          const entityIdsByMetadataName =
            (entityIdsByUserWorkspaceIdAndMetadataName[principalId] ??= {});

          (entityIdsByMetadataName[metadataName] ??= []).push(entityId);
          break;
        }
        default:
          assertUnreachable(principalType);
      }
    }

    return { entityIdsByUserWorkspaceIdAndMetadataName };
  }
}
