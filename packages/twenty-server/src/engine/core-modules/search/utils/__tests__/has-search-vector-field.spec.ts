import { FieldMetadataType } from 'twenty-shared/types';

import { hasSearchVectorField } from 'src/engine/core-modules/search/utils/has-search-vector-field';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { SEARCH_VECTOR_FIELD } from 'src/engine/metadata-modules/search-field-metadata/constants/search-vector-field.constants';

const NAME_FIELD_UNIVERSAL_IDENTIFIER = 'name-field';
const SEARCH_VECTOR_FIELD_UNIVERSAL_IDENTIFIER = 'search-vector-field';
const MISNAMED_TS_VECTOR_FIELD_UNIVERSAL_IDENTIFIER =
  'misnamed-ts-vector-field';

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    [NAME_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
      universalIdentifier: NAME_FIELD_UNIVERSAL_IDENTIFIER,
      objectMetadataId: 'object-metadata-id',
      name: 'name',
      type: FieldMetadataType.TEXT,
    }),
    [SEARCH_VECTOR_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
      universalIdentifier: SEARCH_VECTOR_FIELD_UNIVERSAL_IDENTIFIER,
      objectMetadataId: 'object-metadata-id',
      name: SEARCH_VECTOR_FIELD.name,
      type: FieldMetadataType.TS_VECTOR,
    }),
    [MISNAMED_TS_VECTOR_FIELD_UNIVERSAL_IDENTIFIER]: getFlatFieldMetadataMock({
      universalIdentifier: MISNAMED_TS_VECTOR_FIELD_UNIVERSAL_IDENTIFIER,
      objectMetadataId: 'object-metadata-id',
      name: 'otherVector',
      type: FieldMetadataType.TS_VECTOR,
    }),
  },
};

describe('hasSearchVectorField', () => {
  it('returns true when the object has a searchVector field', () => {
    expect(
      hasSearchVectorField({
        flatObjectMetadata: {
          fieldUniversalIdentifiers: [
            NAME_FIELD_UNIVERSAL_IDENTIFIER,
            SEARCH_VECTOR_FIELD_UNIVERSAL_IDENTIFIER,
          ],
        },
        flatFieldMetadataMaps,
      }),
    ).toBe(true);
  });

  it('returns false when the object has no searchVector field', () => {
    expect(
      hasSearchVectorField({
        flatObjectMetadata: {
          fieldUniversalIdentifiers: [
            NAME_FIELD_UNIVERSAL_IDENTIFIER,
            MISNAMED_TS_VECTOR_FIELD_UNIVERSAL_IDENTIFIER,
          ],
        },
        flatFieldMetadataMaps,
      }),
    ).toBe(false);
  });

  it('returns false when the searchVector field is missing from the field maps', () => {
    expect(
      hasSearchVectorField({
        flatObjectMetadata: {
          fieldUniversalIdentifiers: [SEARCH_VECTOR_FIELD_UNIVERSAL_IDENTIFIER],
        },
        flatFieldMetadataMaps: { byUniversalIdentifier: {} },
      }),
    ).toBe(false);
  });
});
