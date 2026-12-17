import { getIndexSettingsFormAiContext } from '@/settings/data-model/indexes/forms/utils/getIndexSettingsFormAiContext';
import { IndexType } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

const name = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: company,
  fieldName: 'name',
});
const address = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: company,
  fieldName: 'address',
});

describe('getIndexSettingsFormAiContext', () => {
  it('should give the existing indexes with their columns in order', () => {
    const { existingIndexes } = getIndexSettingsFormAiContext({
      objectMetadataItem: {
        ...company,
        indexMetadatas: [
          {
            id: 'index-id',
            applicationId: 'application-id',
            name: 'IDX_CITY_NAME',
            indexType: IndexType.BTREE,
            isUnique: false,
            isSystemSideEffect: false,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
            indexFieldMetadatas: [
              { fieldMetadataId: name.id, subFieldName: null, order: 1 },
              {
                fieldMetadataId: address.id,
                subFieldName: 'addressCity',
                order: 0,
              },
            ].map((indexField) => ({
              ...indexField,
              id: `index-field-${indexField.order}`,
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z',
            })),
          },
        ],
      },
      indexableFields: [name, address],
    });

    expect(existingIndexes).toEqual([
      {
        indexType: IndexType.BTREE,
        isUnique: false,
        indexWhereClause: undefined,
        fields: [`${address.label} > addressCity`, name.label],
      },
    ]);
  });
});
