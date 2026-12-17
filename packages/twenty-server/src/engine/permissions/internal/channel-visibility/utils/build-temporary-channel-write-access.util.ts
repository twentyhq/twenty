import { type FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { CHANNEL_WRITE_ACCESS_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/channel-visibility/constants/channel-write-access-object-universal-identifiers.constant';
import { type TemporaryChannelWriteAccess } from 'src/engine/permissions/internal/channel-visibility/types/temporary-channel-write-access.type';
import { isAdminChannelWriteAccessRestored } from 'src/engine/permissions/internal/channel-visibility/utils/is-admin-channel-write-access-restored.util';
import { isApiKeyExemptFromChannelVisibility } from 'src/engine/permissions/internal/channel-visibility/utils/is-api-key-exempt-from-channel-visibility.util';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

// TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
export const buildTemporaryChannelWriteAccess = ({
  featureFlagsMap,
  flatRoleMaps,
  flatObjectMetadataMaps,
}: {
  featureFlagsMap: Partial<Record<FeatureFlagKey, boolean>>;
  flatRoleMaps: Pick<FlatEntityMaps<FlatRole>, 'byUniversalIdentifier'>;
  flatObjectMetadataMaps: Pick<
    FlatEntityMaps<FlatObjectMetadata>,
    'byUniversalIdentifier'
  >;
}): TemporaryChannelWriteAccess | undefined => {
  const adminFlatRole =
    flatRoleMaps.byUniversalIdentifier[ADMIN_ROLE_UNIVERSAL_IDENTIFIER];
  const isRestoredForAdminMembers =
    isAdminChannelWriteAccessRestored(featureFlagsMap);
  const apiKeysBaseAccessRoleId = isApiKeyExemptFromChannelVisibility(
    featureFlagsMap,
  )
    ? flatRoleMaps.byUniversalIdentifier[
        getPrincipalBaseAccessRoleUniversalIdentifier({
          principal: { type: 'apiKeys' },
        })
      ]?.id
    : undefined;

  if (
    !isDefined(adminFlatRole) ||
    (!isRestoredForAdminMembers && !isDefined(apiKeysBaseAccessRoleId))
  ) {
    return undefined;
  }

  return {
    objectMetadataIds: CHANNEL_WRITE_ACCESS_OBJECT_UNIVERSAL_IDENTIFIERS.map(
      (universalIdentifier) =>
        flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier]?.id,
    ).filter(isDefined),
    adminRoleId: adminFlatRole.id,
    adminWriteAccess: {
      canCreateAllRecords: adminFlatRole.canCreateAllObjectRecords,
      canUpdateAllRecords: adminFlatRole.canUpdateAllObjectRecords,
      canSoftDeleteAllRecords: adminFlatRole.canSoftDeleteAllObjectRecords,
      canDestroyAllRecords: adminFlatRole.canDestroyAllObjectRecords,
    },
    isRestoredForAdminMembers,
    apiKeysBaseAccessRoleId,
  };
};
