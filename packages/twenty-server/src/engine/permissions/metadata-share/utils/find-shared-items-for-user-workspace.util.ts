/* @license Enterprise */

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/types/metadata-share-cache-data-maps.type';

// One entry per role of the member: what is shared with that role, by permission flag
export const findSharedItemsForUserWorkspace = ({
  userWorkspaceId,
  metadataShareCacheDataMaps: {
    featureFlagsMap,
    sharedItemUniversalIdentifiersByRoleId = {},
    roleIdsByTarget = createEmptyRoleIdsByTarget(),
  },
}: {
  userWorkspaceId: string;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
}) =>
  featureFlagsMap[FeatureFlagKey.IS_METADATA_SHARING_ENABLED]
    ? (roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? [])
        .map((roleId) => sharedItemUniversalIdentifiersByRoleId[roleId])
        .filter(isDefined)
    : [];
