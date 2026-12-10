import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type StandardObjectName = keyof typeof STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS;

export const buildFlatObjectMetadataMapsByName = ({
  standardObjectNames = [],
  customObjectNames = [],
}: {
  standardObjectNames?: StandardObjectName[];
  customObjectNames?: string[];
}): FlatEntityMaps<FlatObjectMetadata> =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: [
      ...standardObjectNames.map((nameSingular) =>
        getFlatObjectMetadataMock({
          nameSingular,
          universalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS[nameSingular],
        }),
      ),
      ...customObjectNames.map((nameSingular) =>
        getFlatObjectMetadataMock({
          nameSingular,
          isCustom: true,
          universalIdentifier: `custom-${nameSingular}`,
        }),
      ),
    ],
    flatEntityMaps: createEmptyFlatEntityMaps(),
  });
