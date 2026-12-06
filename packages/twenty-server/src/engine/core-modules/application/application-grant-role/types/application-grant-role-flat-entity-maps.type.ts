import { type ApplicationGrantRoleMetadataName } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';

export type ApplicationGrantRoleFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  MetadataToFlatEntityMapsKey<
    Exclude<ApplicationGrantRoleMetadataName, 'roleTarget'>
  >
>;
