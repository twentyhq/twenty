/* @license Enterprise */

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import {
  type PermissionsMetadataMaps,
  type PermissionsObjectAccessRequest,
} from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsMainRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-main-role-ids.util';

export type RelatedRecordPathUnreadableNestedField = {
  fieldMetadataId: string;
  sourceObjectMetadataId: string | null;
  sourceFieldMetadataId: string;
};

export const findRelatedRecordPathUnreadableNestedFields = ({
  principals,
  metadataMaps: { rolesPermissions, flatFieldMetadataMaps },
  flatObjectMetadata,
}: Pick<PermissionsObjectAccessRequest, 'principals' | 'flatObjectMetadata'> & {
  metadataMaps: Pick<
    PermissionsMetadataMaps,
    'rolesPermissions' | 'flatFieldMetadataMaps'
  >;
}): RelatedRecordPathUnreadableNestedField[] => {
  const unreadableNestedFieldBySourceKey = new Map<
    string,
    RelatedRecordPathUnreadableNestedField
  >();

  for (const roleId of getPermissionsPrincipalsMainRoleIds(principals)) {
    const unreadableNestedFields =
      rolesPermissions[roleId]?.objects[flatObjectMetadata.id]
        ?.unreadableNestedFields ?? [];

    for (const {
      fieldMetadataId,
      sourceFieldMetadataId,
    } of unreadableNestedFields) {
      unreadableNestedFieldBySourceKey.set(
        `${fieldMetadataId}:${sourceFieldMetadataId}`,
        {
          fieldMetadataId,
          sourceObjectMetadataId:
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: sourceFieldMetadataId,
              flatEntityMaps: flatFieldMetadataMaps,
            })?.objectMetadataId ?? null,
          sourceFieldMetadataId,
        },
      );
    }
  }

  return [...unreadableNestedFieldBySourceKey.values()];
};
