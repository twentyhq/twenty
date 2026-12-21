import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';

import { buildLabelMatchOnUpsert } from 'src/engine/core-modules/record-crud/utils/build-label-match-on-upsert.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';

const OBJECT_ID = 'company-object-id';
const NAME_FIELD_ID = 'name-field-id';
const SEARCH_VECTOR_FIELD_ID = 'search-vector-field-id';

const buildFlatEntityMaps = <TFlatEntity extends SyncableFlatEntity>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const buildObject = (universalIdentifier: string) =>
  getFlatObjectMetadataMock({
    id: OBJECT_ID,
    universalIdentifier,
    nameSingular: 'company',
    labelIdentifierFieldMetadataId: NAME_FIELD_ID,
  });

const buildFieldMaps = (
  nameFieldType: FieldMetadataType = FieldMetadataType.TEXT,
) =>
  buildFlatEntityMaps<FlatFieldMetadata>([
    getFlatFieldMetadataMock({
      id: NAME_FIELD_ID,
      universalIdentifier: 'name-field-uid',
      objectMetadataId: OBJECT_ID,
      type: nameFieldType,
      name: 'name',
    }),
    getFlatFieldMetadataMock({
      id: SEARCH_VECTOR_FIELD_ID,
      universalIdentifier: 'search-vector-field-uid',
      objectMetadataId: OBJECT_ID,
      type: FieldMetadataType.TS_VECTOR,
      name: 'searchVector',
    }),
  ]);

const NAME_SEARCH_FIELD: FlatSearchFieldMetadata = {
  id: 'name-search-field-id',
  universalIdentifier: 'name-search-field-uid',
  objectMetadataId: OBJECT_ID,
  objectMetadataUniversalIdentifier:
    STANDARD_OBJECTS.company.universalIdentifier,
  fieldMetadataId: NAME_FIELD_ID,
  fieldMetadataUniversalIdentifier: 'name-field-uid',
  tsVectorFieldMetadataId: SEARCH_VECTOR_FIELD_ID,
  tsVectorFieldMetadataUniversalIdentifier: 'search-vector-field-uid',
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-uid',
  position: 0,
  isSystemSideEffect: true,
  workspaceId: 'workspace-id',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('buildLabelMatchOnUpsert', () => {
  it('matches companies by name and names the search vector that holds it', () => {
    expect(
      buildLabelMatchOnUpsert({
        flatObjectMetadata: buildObject(
          STANDARD_OBJECTS.company.universalIdentifier,
        ),
        flatFieldMetadataMaps: buildFieldMaps(),
        flatSearchFieldMetadataMaps:
          buildFlatEntityMaps<FlatSearchFieldMetadata>([NAME_SEARCH_FIELD]),
      }),
    ).toEqual({
      labelFieldName: 'name',
      searchVectorFieldName: 'searchVector',
    });
  });

  it('names no search vector when the name was taken out of search', () => {
    expect(
      buildLabelMatchOnUpsert({
        flatObjectMetadata: buildObject(
          STANDARD_OBJECTS.company.universalIdentifier,
        ),
        flatFieldMetadataMaps: buildFieldMaps(),
        flatSearchFieldMetadataMaps:
          buildFlatEntityMaps<FlatSearchFieldMetadata>([]),
      })?.searchVectorFieldName,
    ).toBeUndefined();
  });

  it('does not match people by name', () => {
    expect(
      buildLabelMatchOnUpsert({
        flatObjectMetadata: buildObject(
          STANDARD_OBJECTS.person.universalIdentifier,
        ),
        flatFieldMetadataMaps: buildFieldMaps(),
        flatSearchFieldMetadataMaps:
          buildFlatEntityMaps<FlatSearchFieldMetadata>([NAME_SEARCH_FIELD]),
      }),
    ).toBeUndefined();
  });

  it('does not match when the label is not a text field', () => {
    expect(
      buildLabelMatchOnUpsert({
        flatObjectMetadata: buildObject(
          STANDARD_OBJECTS.company.universalIdentifier,
        ),
        flatFieldMetadataMaps: buildFieldMaps(FieldMetadataType.FULL_NAME),
        flatSearchFieldMetadataMaps:
          buildFlatEntityMaps<FlatSearchFieldMetadata>([NAME_SEARCH_FIELD]),
      }),
    ).toBeUndefined();
  });
});
