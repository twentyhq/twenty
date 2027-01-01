import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { type ROLE_DOCUMENT_METADATA_NAMES } from 'src/engine/metadata-modules/role/constants/role-document-metadata-names.constant';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';

export type RoleDocumentFlatEntityMapsKey = MetadataToFlatEntityMapsKey<
  (typeof ROLE_DOCUMENT_METADATA_NAMES)[number]
>;

export type RoleDocumentUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  RoleDocumentFlatEntityMapsKey
>;
