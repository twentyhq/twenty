import { ROLE_TARGET_FOREIGN_KEY_PROPERTIES } from 'src/engine/metadata-modules/flat-role-target/constants/role-target-foreign-key-properties.constant';
import { type MetadataEntityPropertyName } from 'src/engine/metadata-modules/flat-entity/constant/all-entity-properties-configuration-by-metadata-name.constant';

export const ROLE_TARGET_TARGET_ID_PROPERTIES = [
  ...ROLE_TARGET_FOREIGN_KEY_PROPERTIES,
  'targetApplicationId',
] as const satisfies MetadataEntityPropertyName<'roleTarget'>[];
