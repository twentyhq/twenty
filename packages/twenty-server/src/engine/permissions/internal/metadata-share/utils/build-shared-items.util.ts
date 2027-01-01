/* @license Enterprise */

import groupBy from 'lodash.groupby';
import { isDefined } from 'twenty-shared/utils';

import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type SharedItemDTO } from 'src/engine/permissions/internal/metadata-share/dtos/shared-item.dto';
import { type FlatShareableMetadata } from 'src/engine/permissions/internal/metadata-share/types/flat-shareable-metadata.type';
import { buildMetadataShares } from 'src/engine/permissions/internal/metadata-share/utils/build-metadata-shares.util';

export const buildSharedItems = ({
  metadataName,
  flatShareableMetadataMaps,
  flatRolePermissionFlags,
  flatWorkspaceMemberMaps,
  ...flatMaps
}: Parameters<typeof buildMetadataShares>[0] & {
  flatShareableMetadataMaps: FlatEntityMaps<FlatShareableMetadata>;
}): SharedItemDTO[] => {
  const { foreignKey } =
    ALL_MANY_TO_ONE_METADATA_RELATIONS.rolePermissionFlag[metadataName];

  return Object.entries(
    groupBy(
      flatRolePermissionFlags.filter((flatRolePermissionFlag) =>
        isDefined(flatRolePermissionFlag[foreignKey]),
      ),
      foreignKey,
    ),
  ).flatMap(([metadataId, itemFlatRolePermissionFlags]) => {
    const flatMetadata =
      findFlatEntityByIdInFlatEntityMaps<FlatShareableMetadata>({
        flatEntityId: metadataId,
        flatEntityMaps: flatShareableMetadataMaps,
      });

    if (!isDefined(flatMetadata)) {
      return [];
    }

    const { createdByUserWorkspaceId } = flatMetadata;

    return buildMetadataShares({
      metadataName,
      flatRolePermissionFlags: itemFlatRolePermissionFlags,
      flatWorkspaceMemberMaps,
      ...flatMaps,
    }).map((share) => ({
      ...share,
      metadataName,
      metadataId,
      label: 'label' in flatMetadata ? flatMetadata.label : flatMetadata.name,
      ownerWorkspaceMemberId: isDefined(createdByUserWorkspaceId)
        ? (flatWorkspaceMemberMaps.idByUserWorkspaceId[
            createdByUserWorkspaceId
          ] ?? null)
        : null,
    }));
  });
};
