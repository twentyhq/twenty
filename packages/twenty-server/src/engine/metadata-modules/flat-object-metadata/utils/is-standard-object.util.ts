import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// until a workspace runs the sync that adds a standard object, a custom object can hold its name
export const isStandardObject = ({
  flatObjectMetadataMaps,
  nameSingular,
}: {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  nameSingular: keyof typeof STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS;
}): boolean =>
  findFlatEntityByUniversalIdentifier({
    flatEntityMaps: flatObjectMetadataMaps,
    universalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS[nameSingular],
  })?.nameSingular === nameSingular;
