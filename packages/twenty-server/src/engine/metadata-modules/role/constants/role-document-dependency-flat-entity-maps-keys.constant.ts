import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNamesForValidation } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names-for-validation.util';
import { ROLE_DOCUMENT_METADATA_NAMES } from 'src/engine/metadata-modules/role/constants/role-document-metadata-names.constant';

export const ROLE_DOCUMENT_DEPENDENCY_FLAT_ENTITY_MAPS_KEYS = [
  ...new Set(
    ROLE_DOCUMENT_METADATA_NAMES.flatMap((metadataName) => [
      metadataName,
      ...getMetadataRelatedMetadataNamesForValidation(metadataName),
    ]),
  ),
].map(getMetadataFlatEntityMapsKey);
