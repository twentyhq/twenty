import { FieldMetadataType } from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { ROLES_PERMISSIONS_ROWS_REQUIREMENT } from 'src/engine/metadata-modules/role/constants/roles-permissions-rows-requirement.constant';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const hasRolesPermissionsChangedInWorkspaceMigration = ({
  actions,
  flatFieldMetadataMaps,
}: {
  actions: AllUniversalWorkspaceMigrationAction[];
  flatFieldMetadataMaps:
    | Pick<AllFlatEntityMaps['flatFieldMetadataMaps'], 'byUniversalIdentifier'>
    | undefined;
}): boolean =>
  actions.some((action) => {
    if (action.metadataName !== 'fieldMetadata') {
      return action.metadataName in ROLES_PERMISSIONS_ROWS_REQUIREMENT;
    }

    switch (action.type) {
      case 'create':
        return action.flatEntities.some(
          ({ type }) => type === FieldMetadataType.MORPH_RELATION,
        );
      case 'update':
        return (
          flatFieldMetadataMaps?.byUniversalIdentifier[
            action.universalIdentifier
          ]?.type === FieldMetadataType.MORPH_RELATION
        );
      // The database cascades the delete to the permissions of the field
      case 'delete':
        return true;
    }
  });
