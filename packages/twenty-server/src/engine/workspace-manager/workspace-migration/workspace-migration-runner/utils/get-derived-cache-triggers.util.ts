import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { ROLES_PERMISSIONS_ROWS_REQUIREMENT } from 'src/engine/metadata-modules/role/constants/roles-permissions-rows-requirement.constant';

const ROLES_PERMISSIONS_FLAT_ENTITY_MAPS_KEYS = Object.values(ALL_METADATA_NAME)
  .filter((metadataName) => metadataName in ROLES_PERMISSIONS_ROWS_REQUIREMENT)
  .map(getMetadataFlatEntityMapsKey);

export type DerivedCacheTriggers = {
  hasRolesPermissionsChanged: boolean;
  hasWorkflowVersionsChanged: boolean;
  hasApplicationVariablesChanged: boolean;
};

export const getDerivedCacheTriggers = (
  flatEntityMapsKeys: (keyof AllFlatEntityMaps)[],
): DerivedCacheTriggers => ({
  hasRolesPermissionsChanged: flatEntityMapsKeys.some((flatEntityMapsKey) =>
    ROLES_PERMISSIONS_FLAT_ENTITY_MAPS_KEYS.includes(flatEntityMapsKey),
  ),
  hasWorkflowVersionsChanged: flatEntityMapsKeys.includes(
    'flatWorkflowVersionMaps',
  ),
  hasApplicationVariablesChanged: flatEntityMapsKeys.includes(
    'flatApplicationVariableMaps',
  ),
});
