import { FieldMetadataType } from 'twenty-shared/types';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { isRolesCacheMetadataName } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/is-roles-cache-metadata-name.util';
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
      return isRolesCacheMetadataName(action.metadataName);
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
