import { buildIndexSettingsFormAiIntegration } from '@/settings/data-model/indexes/forms/utils/buildIndexSettingsFormAiIntegration';
import { encodeIndexableOptionValue } from '@/settings/data-model/indexes/utils/encodeIndexableOptionValue';
import { IndexType } from '~/generated-metadata/graphql';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

const findFieldOrThrow = (fieldName: string) => {
  const field = company.fields.find(({ name }) => name === fieldName);

  if (field === undefined) {
    throw new Error(`Field ${fieldName} not found`);
  }

  return field;
};

const name = findFieldOrThrow('name');
const address = findFieldOrThrow('address');
const cityOptionValue = encodeIndexableOptionValue(address.id, 'addressCity');

const buildIntegration = (onUpdate = jest.fn()) =>
  buildIndexSettingsFormAiIntegration({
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
    values: {
      fields: [{ fieldMetadataId: name.id, subFieldName: null }],
      indexType: IndexType.BTREE,
    },
    validationErrors: [],
    onUpdate,
  });

describe('buildIndexSettingsFormAiIntegration', () => {
  it('should offer each column, with one option per sub-field', () => {
    const { editableFields, values } = buildIntegration();
    const optionValues = editableFields[0].options?.map(({ value }) => value);

    expect(optionValues).toContain(name.id);
    expect(optionValues).toContain(cityOptionValue);
    expect(optionValues).not.toContain(address.id);
    expect(values).toEqual({ fields: [name.id], indexType: IndexType.BTREE });
  });

  it('should give the existing indexes with their columns in order', () => {
    expect(buildIntegration().context.existingIndexes).toEqual([
      {
        indexType: IndexType.BTREE,
        isUnique: false,
        indexWhereClause: undefined,
        fields: [`${address.label} > addressCity`, name.label],
      },
    ]);
  });

  it('should keep the order of the columns and drop repeated ones', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      fields: [cityOptionValue, name.id, cityOptionValue],
      indexType: 'GIN',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      fields: [
        { fieldMetadataId: address.id, subFieldName: 'addressCity' },
        { fieldMetadataId: name.id, subFieldName: null },
      ],
      indexType: IndexType.GIN,
    });
  });
});
