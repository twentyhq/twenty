/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { RecordShareAccessLevel } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatMetadataShareMaps } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share-maps.type';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';

const FLAT_METADATA_SHARE_ROWS_REQUIREMENT = {
  metadataShare: [
    'id',
    'metadataName',
    'metadataId',
    'sharedWithUserWorkspaceId',
    'sharedWithRoleId',
    'accessLevel',
  ],
  workflow: ['id', 'universalIdentifier'],
} as const satisfies WorkspaceCacheRowsRequirement;

@Injectable()
@WorkspaceCache('flatMetadataShareMaps', { packingPonderation: 1 })
export class WorkspaceFlatMetadataShareMapCacheService extends WorkspaceCacheProvider<FlatMetadataShareMaps> {
  override readonly rowsRequirement = FLAT_METADATA_SHARE_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_METADATA_SHARE_ROWS_REQUIREMENT
  >): FlatMetadataShareMaps {
    const universalIdentifierByMetadataIdByMetadataName: Partial<
      Record<string, Partial<Record<string, string>>>
    > = {
      [ShareableMetadataName.WORKFLOW]: Object.fromEntries(
        rows.workflow.map(({ id, universalIdentifier }) => [
          id,
          universalIdentifier,
        ]),
      ),
    };

    const flatMetadataShareMaps: FlatMetadataShareMaps = {
      byId: {},
      idsBySharedWithUserWorkspaceId: {},
      idsBySharedWithRoleId: {},
    };

    for (const metadataShare of rows.metadataShare) {
      const metadataUniversalIdentifier =
        universalIdentifierByMetadataIdByMetadataName[
          metadataShare.metadataName
        ]?.[metadataShare.metadataId];

      if (!isDefined(metadataUniversalIdentifier)) {
        continue;
      }

      flatMetadataShareMaps.byId[metadataShare.id] = {
        id: metadataShare.id,
        metadataName: metadataShare.metadataName,
        metadataId: metadataShare.metadataId,
        sharedWithUserWorkspaceId: metadataShare.sharedWithUserWorkspaceId,
        sharedWithRoleId: metadataShare.sharedWithRoleId,
        accessLevel:
          metadataShare.accessLevel ?? RecordShareAccessLevel.READ_WRITE,
        metadataUniversalIdentifier,
      };

      if (isDefined(metadataShare.sharedWithUserWorkspaceId)) {
        (flatMetadataShareMaps.idsBySharedWithUserWorkspaceId[
          metadataShare.sharedWithUserWorkspaceId
        ] ??= []).push(metadataShare.id);
      }

      if (isDefined(metadataShare.sharedWithRoleId)) {
        (flatMetadataShareMaps.idsBySharedWithRoleId[
          metadataShare.sharedWithRoleId
        ] ??= []).push(metadataShare.id);
      }
    }

    return flatMetadataShareMaps;
  }
}
