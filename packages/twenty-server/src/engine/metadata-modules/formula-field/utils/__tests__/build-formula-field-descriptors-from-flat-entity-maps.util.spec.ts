import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildFormulaFieldDescriptorsFromFlatEntityMaps } from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-flat-entity-maps.util';

const GADGET_FLAT_OBJECT_METADATA = getFlatObjectMetadataMock({
  universalIdentifier: 'gadget-uid',
  nameSingular: 'gadget',
});

const WORKSPACE_MEMBER_FLAT_OBJECT_METADATA = getFlatObjectMetadataMock({
  universalIdentifier: STANDARD_OBJECTS.workspaceMember.universalIdentifier,
  nameSingular: 'workspaceMember',
});

const findFieldNames = (flatObjectMetadata: FlatObjectMetadata) =>
  buildFormulaFieldDescriptorsFromFlatEntityMaps({
    flatObjectMetadata,
    flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [
        GADGET_FLAT_OBJECT_METADATA,
        WORKSPACE_MEMBER_FLAT_OBJECT_METADATA,
      ],
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
  }).map(({ name }) => name);

describe('buildFormulaFieldDescriptorsFromFlatEntityMaps', () => {
  it('should not let the workspace member object, whose records are cached without a reader, read the current workspace member', () => {
    expect(findFieldNames(GADGET_FLAT_OBJECT_METADATA)).toEqual([
      '$currentWorkspaceMember',
    ]);
    expect(findFieldNames(WORKSPACE_MEMBER_FLAT_OBJECT_METADATA)).toEqual([]);
  });
});
