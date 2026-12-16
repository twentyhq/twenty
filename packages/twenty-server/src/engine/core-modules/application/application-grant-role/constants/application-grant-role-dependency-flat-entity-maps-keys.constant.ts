import { APPLICATION_GRANT_ROLE_METADATA_NAMES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-metadata-names.constant';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';

// The grant's own maps plus what their validators look up, such as all roles for label uniqueness
export const APPLICATION_GRANT_ROLE_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS = [
  ...new Set(
    APPLICATION_GRANT_ROLE_METADATA_NAMES.flatMap((metadataName) => [
      metadataName,
      ...getMetadataRelatedMetadataNamesForValidation(metadataName),
    ]),
  ),
].map(getMetadataFlatEntityMapsKey);
