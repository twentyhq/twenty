import { FieldMetadataType, RelationType, RecordFilterOperand } from '@/types';
import { type RecordFilter } from '@/utils';
import {
  type FieldShared,
  turnRecordFilterIntoRecordGqlOperationFilter,
} from '@/utils/filter/turnRecordFilterIntoGqlOperationFilter';

const fields = [
  { id: 'f-text', name: 'name', type: FieldMetadataType.TEXT, label: 'Name' },
  {
    id: 'f-number',
    name: 'amount',
    type: FieldMetadataType.NUMBER,
    label: 'Amount',
  },
  {
    id: 'f-date',
    name: 'createdAt',
    type: FieldMetadataType.DATE,
    label: 'Created At',
  },
  {
    id: 'f-datetime',
    name: 'updatedAt',
    type: FieldMetadataType.DATE_TIME,
    label: 'Updated At',
  },
  {
    id: 'f-select',
    name: 'status',
    type: FieldMetadataType.SELECT,
    label: 'Status',
  },
  {
    id: 'f-multiselect',
    name: 'tags',
    type: FieldMetadataType.MULTI_SELECT,
    label: 'Tags',
  },
  {
    id: 'f-rating',
    name: 'rating',
    type: FieldMetadataType.RATING,
    label: 'Rating',
  },
  {
    id: 'f-relation',
    name: 'company',
    type: FieldMetadataType.RELATION,
    label: 'Company',
  },
  {
    id: 'f-relation-account-owner',
    name: 'accountOwner',
    type: FieldMetadataType.RELATION,
    label: 'Account Owner',
  },
  {
    id: 'f-morph-relation',
    name: 'target',
    type: FieldMetadataType.MORPH_RELATION,
    label: 'Target',
    morphRelations: [
      {
        type: RelationType.MANY_TO_ONE,
        targetObjectMetadata: {
          id: 'o-person',
          nameSingular: 'person',
          namePlural: 'people',
        },
      },
      {
        type: RelationType.MANY_TO_ONE,
        targetObjectMetadata: {
          id: 'o-company',
          nameSingular: 'company',
          namePlural: 'companies',
        },
      },
    ],
  },
  {
    id: 'f-bool',
    name: 'isActive',
    type: FieldMetadataType.BOOLEAN,
    label: 'Is Active',
  },
  {
    id: 'f-rawjson',
    name: 'metadata',
    type: FieldMetadataType.RAW_JSON,
    label: 'Metadata',
  },
  {
    id: 'f-files',
    name: 'attachments',
    type: FieldMetadataType.FILES,
    label: 'Attachments',
  },
  {
    id: 'f-tsvector',
    name: 'search',
    type: FieldMetadataType.TS_VECTOR,
    label: 'Search',
  },
  {
    id: 'f-currency',
    name: 'revenue',
    type: FieldMetadataType.CURRENCY,
    label: 'Revenue',
  },
  {
    id: 'f-fullname',
    name: 'fullName',
    type: FieldMetadataType.FULL_NAME,
    label: 'Full Name',
  },
  {
    id: 'f-address',
    name: 'location',
    type: FieldMetadataType.ADDRESS,
    label: 'Location',
  },
  {
    id: 'f-actor',
    name: 'actor',
    type: FieldMetadataType.ACTOR,
    label: 'Actor',
  },
  {
    id: 'f-phones',
    name: 'phone',
    type: FieldMetadataType.PHONES,
    label: 'Phone',
  },
  {
    id: 'f-emails',
    name: 'email',
    type: FieldMetadataType.EMAILS,
    label: 'Email',
  },
  {
    id: 'f-links',
    name: 'website',
    type: FieldMetadataType.LINKS,
    label: 'Website',
  },
  {
    id: 'f-array',
    name: 'items',
    type: FieldMetadataType.ARRAY,
    label: 'Items',
  },
  {
    id: 'f-uuid',
    name: 'recordId',
    type: FieldMetadataType.UUID,
    label: 'Record ID',
  },
];

const filterValueDependencies = { timeZone: 'UTC' };

const fieldMetadataItemById = new Map(fields.map((field) => [field.id, field]));

const makeFilter = (
  fieldMetadataId: string,
  operand: RecordFilterOperand,
  value: string,
  type: string = 'TEXT',
  subFieldName?: string,
) =>
  ({
    id: 'test-filter',
    fieldMetadataId,
    value,
    type: type as any,
    operand,
    subFieldName,
  }) as RecordFilter;

describe('turnRecordFilterIntoRecordGqlOperationFilter', () => {
  it('should return undefined when field metadata is not found', () => {
    const result = turnRecordFilterIntoRecordGqlOperationFilter({
      filterValueDependencies,
      recordFilter: makeFilter(
        'nonexistent',
        RecordFilterOperand.CONTAINS,
        'x',
      ),
      fieldMetadataItemById,
    });

    expect(result).toBeUndefined();
  });

  it('should return undefined when value is empty for non-emptiness operand', () => {
    const result = turnRecordFilterIntoRecordGqlOperationFilter({
      filterValueDependencies,
      recordFilter: makeFilter('f-text', RecordFilterOperand.CONTAINS, ''),
      fieldMetadataItemById,
    });

    expect(result).toBeUndefined();
  });

  describe('TEXT filter', () => {
    it('should handle CONTAINS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-text',
          RecordFilterOperand.CONTAINS,
          'test',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ name: { ilike: '%test%' } });
    });

    it('should handle DOES_NOT_CONTAIN operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-text',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          'test',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ not: { name: { ilike: '%test%' } } });
    });

    it('should handle IS operand as case-sensitive exact match', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-text', RecordFilterOperand.IS, 'test'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ name: { eq: 'test' } });
    });

    it('should handle IS_NOT operand and include NULL rows', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-text', RecordFilterOperand.IS_NOT, 'test'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [{ name: { neq: 'test' } }, { name: { is: 'NULL' } }],
      });
    });
  });

  describe('NUMBER filter', () => {
    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-number', RecordFilterOperand.IS, '42'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ amount: { eq: 42 } });
    });

    it('should handle IS_NOT operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-number', RecordFilterOperand.IS_NOT, '42'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ amount: { neq: 42 } });
    });

    it('should handle GREATER_THAN_OR_EQUAL operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-number',
          RecordFilterOperand.GREATER_THAN_OR_EQUAL,
          '10',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ amount: { gte: 10 } });
    });

    it('should handle LESS_THAN_OR_EQUAL operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-number',
          RecordFilterOperand.LESS_THAN_OR_EQUAL,
          '100',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ amount: { lte: 100 } });
    });
  });

  describe('DATE filter', () => {
    it('should include both days of an IS_BETWEEN range', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-date',
          RecordFilterOperand.IS_BETWEEN,
          '{"start":"2024-03-15","end":"2024-03-31"}',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        and: [
          { createdAt: { gte: '2024-03-15' } },
          { createdAt: { lt: '2024-04-01' } },
        ],
      });
    });

    it('should throw on an IS_BETWEEN range that ends before it starts', () => {
      expect(() =>
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-date',
            RecordFilterOperand.IS_BETWEEN,
            '{"start":"2024-03-31","end":"2024-03-15"}',
          ),
          fieldMetadataItemById,
        }),
      ).toThrow('Cannot parse date range filter');
    });

    it('should handle IS_AFTER operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-date',
          RecordFilterOperand.IS_AFTER,
          '2024-03-15',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ createdAt: { gte: '2024-03-15' } });
    });

    it('should handle IS_BEFORE operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-date',
          RecordFilterOperand.IS_BEFORE,
          '2024-03-15',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ createdAt: { lt: '2024-03-15' } });
    });

    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-date',
          RecordFilterOperand.IS,
          '2024-03-15',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ createdAt: { eq: '2024-03-15' } });
    });

    it('should handle IS_IN_PAST operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-date', RecordFilterOperand.IS_IN_PAST, ''),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('createdAt.lt');
    });

    it('should handle IS_IN_FUTURE operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-date',
          RecordFilterOperand.IS_IN_FUTURE,
          '',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('createdAt.gte');
    });

    it('should handle IS_TODAY operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-date', RecordFilterOperand.IS_TODAY, ''),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('createdAt.eq');
    });

    it('should handle IS_RELATIVE operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-date',
          RecordFilterOperand.IS_RELATIVE,
          'PAST_7_DAY',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('and');
    });
  });

  describe('DATE_TIME filter', () => {
    it('should resolve the days of an IS_BETWEEN range in the filter time zone', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies: { timeZone: 'Europe/Paris' },
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_BETWEEN,
          '{"start":"2024-03-15","end":"2024-03-31"}',
        ),
        fieldMetadataItemById,
      });

      // The range crosses the switch to summer time on March 31st
      expect(result).toEqual({
        and: [
          { updatedAt: { gte: '2024-03-14T23:00:00Z' } },
          { updatedAt: { lt: '2024-03-31T22:00:00Z' } },
        ],
      });
    });

    it('should handle IS_AFTER operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_AFTER,
          '2024-03-15T10:00:00Z',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('updatedAt.gte');
    });

    it('should handle IS_BEFORE operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_BEFORE,
          '2024-03-15T10:00:00Z',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('updatedAt.lt');
    });

    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS,
          '2024-03-15T10:00:00Z',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('and');
    });

    it('should handle IS_IN_PAST operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_IN_PAST,
          '',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('updatedAt.lt');
    });

    it('should handle IS_IN_FUTURE operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_IN_FUTURE,
          '',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('updatedAt.gt');
    });

    it('should handle IS_TODAY operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_TODAY,
          '',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('and');
    });

    it('should handle IS_RELATIVE operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-datetime',
          RecordFilterOperand.IS_RELATIVE,
          `PAST_7_DAY;;UTC;;`,
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('and');
    });
  });

  describe('RATING filter', () => {
    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-rating', RecordFilterOperand.IS, '3'),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('rating.eq');
    });

    it('should handle GREATER_THAN_OR_EQUAL operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-rating',
          RecordFilterOperand.GREATER_THAN_OR_EQUAL,
          '3',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('rating.in');
    });

    it('should handle LESS_THAN_OR_EQUAL operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-rating',
          RecordFilterOperand.LESS_THAN_OR_EQUAL,
          '3',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('rating.in');
    });

    it('should handle IS_NOT operand as wrapped eq', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-rating', RecordFilterOperand.IS_NOT, '3'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        not: { rating: { eq: 'RATING_3' } },
      });
    });
  });

  describe('BOOLEAN filter', () => {
    it('should handle IS operand with true', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-bool', RecordFilterOperand.IS, 'true'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ isActive: { eq: true } });
    });

    it('should handle IS operand with false', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter('f-bool', RecordFilterOperand.IS, 'false'),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ isActive: { eq: false } });
    });
  });

  describe('SELECT filter', () => {
    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-select',
          RecordFilterOperand.IS,
          '["ACTIVE","PENDING"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('status.in');
    });

    it('should handle IS_NOT operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-select',
          RecordFilterOperand.IS_NOT,
          '["ACTIVE"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('not');
    });
  });

  describe('MULTI_SELECT filter', () => {
    it('should handle CONTAINS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-multiselect',
          RecordFilterOperand.CONTAINS,
          '["TAG1","TAG2"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('tags.containsAny');
    });

    it('should handle DOES_NOT_CONTAIN operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-multiselect',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          '["TAG1"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('or');
    });
  });

  describe('RELATION filter', () => {
    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-relation',
          RecordFilterOperand.IS,
          '["550e8400-e29b-41d4-a716-446655440000"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        companyId: { in: ['550e8400-e29b-41d4-a716-446655440000'] },
      });
    });

    it('should handle IS_NOT operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-relation',
          RecordFilterOperand.IS_NOT,
          '["550e8400-e29b-41d4-a716-446655440000"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          {
            not: {
              companyId: { in: ['550e8400-e29b-41d4-a716-446655440000'] },
            },
          },
          { companyId: { is: 'NULL' } },
        ],
      });
    });

    it('should match any morph target join column for IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-morph-relation',
          RecordFilterOperand.IS,
          '["550e8400-e29b-41d4-a716-446655440000"]',
          'RELATION',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          { targetPersonId: { in: ['550e8400-e29b-41d4-a716-446655440000'] } },
          {
            targetCompanyId: { in: ['550e8400-e29b-41d4-a716-446655440000'] },
          },
        ],
      });
    });

    it('should exclude the selected records from every morph target join column for IS_NOT operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-morph-relation',
          RecordFilterOperand.IS_NOT,
          '["550e8400-e29b-41d4-a716-446655440000"]',
          'RELATION',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        and: [
          {
            or: [
              {
                not: {
                  targetPersonId: {
                    in: ['550e8400-e29b-41d4-a716-446655440000'],
                  },
                },
              },
              { targetPersonId: { is: 'NULL' } },
            ],
          },
          {
            or: [
              {
                not: {
                  targetCompanyId: {
                    in: ['550e8400-e29b-41d4-a716-446655440000'],
                  },
                },
              },
              { targetCompanyId: { is: 'NULL' } },
            ],
          },
        ],
      });
    });

    it('should resolve programmatic current-record morph relation-table filters to every target join column', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies: {
          ...filterValueDependencies,
          currentRecord: {
            id: '11111111-1111-4111-8111-111111111111',
            objectMetadataNameSingular: 'person',
          },
        },
        recordFilter: makeFilter(
          'f-morph-relation',
          RecordFilterOperand.IS,
          JSON.stringify({
            selectedRecordIds: [],
            isCurrentRecordSelected: true,
          }),
          'RELATION',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          { targetPersonId: { in: ['11111111-1111-4111-8111-111111111111'] } },
          {
            targetCompanyId: { in: ['11111111-1111-4111-8111-111111111111'] },
          },
        ],
      });
    });

    it('should use its own join column for a morph relation target without morph relations', () => {
      const fieldMetadataItemByIdWithoutMorphRelations = new Map(
        fieldMetadataItemById,
      );

      fieldMetadataItemByIdWithoutMorphRelations.set('f-morph-relation', {
        id: 'f-morph-relation',
        name: 'target',
        type: FieldMetadataType.MORPH_RELATION,
        label: 'Target',
      });

      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies: {
          ...filterValueDependencies,
          currentRecord: {
            id: '11111111-1111-4111-8111-111111111111',
            objectMetadataNameSingular: 'person',
          },
        },
        recordFilter: makeFilter(
          'f-morph-relation',
          RecordFilterOperand.IS,
          JSON.stringify({
            selectedRecordIds: [],
            isCurrentRecordSelected: true,
          }),
          'RELATION',
        ),
        fieldMetadataItemById: fieldMetadataItemByIdWithoutMorphRelations,
      });

      expect(result).toEqual({
        targetId: { in: ['11111111-1111-4111-8111-111111111111'] },
      });
    });
  });

  describe('RAW_JSON filter', () => {
    it('should handle CONTAINS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-rawjson',
          RecordFilterOperand.CONTAINS,
          'test',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ metadata: { ilike: '%test%' } });
    });

    it('should handle DOES_NOT_CONTAIN operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-rawjson',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          'test',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          { not: { metadata: { ilike: '%test%' } } },
          { metadata: { is: 'NULL' } },
        ],
      });
    });
  });

  describe('FILES filter', () => {
    it('should handle CONTAINS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-files',
          RecordFilterOperand.CONTAINS,
          'doc',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ attachments: { ilike: '%doc%' } });
    });

    it('should handle DOES_NOT_CONTAIN operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-files',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          'doc',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          { not: { attachments: { ilike: '%doc%' } } },
          { attachments: { is: 'NULL' } },
        ],
      });
    });
  });

  describe('TS_VECTOR filter', () => {
    it('should handle VECTOR_SEARCH operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-tsvector',
          RecordFilterOperand.VECTOR_SEARCH,
          'hello world',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({ search: { search: 'hello world' } });
    });
  });

  describe('CURRENCY filter', () => {
    it('should handle GREATER_THAN_OR_EQUAL on amountMicros', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-currency',
          RecordFilterOperand.GREATER_THAN_OR_EQUAL,
          '1000',
          'CURRENCY',
          'amountMicros',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('revenue');
    });

    it('should handle IS_NOT on amountMicros', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-currency',
          RecordFilterOperand.IS_NOT,
          '1000',
          'CURRENCY',
          'amountMicros',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        revenue: { amountMicros: { neq: 1000000000 } },
      });
    });

    it('should convert a decimal amount to integer micros for IS', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-currency',
          RecordFilterOperand.IS,
          '2.01',
          'CURRENCY',
          'amountMicros',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        revenue: { amountMicros: { eq: 2010000 } },
      });
    });

    it('should convert a decimal amount to integer micros for IS_NOT', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-currency',
          RecordFilterOperand.IS_NOT,
          '4.03',
          'CURRENCY',
          'amountMicros',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        revenue: { amountMicros: { neq: 4030000 } },
      });
    });

    it('should convert a decimal amount to integer micros for range operands', () => {
      const lessThanOrEqualResult =
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-currency',
            RecordFilterOperand.LESS_THAN_OR_EQUAL,
            '2.01',
            'CURRENCY',
            'amountMicros',
          ),
          fieldMetadataItemById,
        });

      const greaterThanOrEqualResult =
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-currency',
            RecordFilterOperand.GREATER_THAN_OR_EQUAL,
            '4.03',
            'CURRENCY',
            'amountMicros',
          ),
          fieldMetadataItemById,
        });

      expect(lessThanOrEqualResult).toEqual({
        revenue: { amountMicros: { lte: 2010000 } },
      });
      expect(greaterThanOrEqualResult).toEqual({
        revenue: { amountMicros: { gte: 4030000 } },
      });
    });
  });

  describe('FULL_NAME filter', () => {
    it('should handle CONTAINS operand without subfield', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-fullname',
          RecordFilterOperand.CONTAINS,
          'John',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('or');
    });
  });

  describe('ADDRESS filter', () => {
    it('should handle CONTAINS operand without subfield', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-address',
          RecordFilterOperand.CONTAINS,
          'Paris',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('or');
    });
  });

  describe('ACTOR filter', () => {
    it('should handle CONTAINS with a value matching a source - includes source in filter', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-actor',
          RecordFilterOperand.CONTAINS,
          'api',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          {
            actor: {
              name: { ilike: '%api%' },
            },
          },
          {
            actor: {
              source: { in: ['API'] },
            },
          },
        ],
      });
    });

    it('should handle CONTAINS with no matching source - no empty {} or [] in filter', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-actor',
          RecordFilterOperand.CONTAINS,
          'xyz123',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        or: [
          {
            actor: {
              name: { ilike: '%xyz123%' },
            },
          },
        ],
      });
      const json = JSON.stringify(result);
      expect(json).not.toContain('[]');
      expect(json).not.toContain('{}');
    });

    it('should handle DOES_NOT_CONTAIN with a value matching a source - includes not source in filter', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-actor',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          'api',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        and: [
          {
            not: {
              actor: {
                name: { ilike: '%api%' },
              },
            },
          },
          {
            not: {
              actor: {
                source: { in: ['API'] },
              },
            },
          },
        ],
      });
    });

    it('should handle DOES_NOT_CONTAIN with no matching source - no empty {} or [] in filter', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-actor',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          'xyz123',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        and: [
          {
            not: {
              actor: {
                name: { ilike: '%xyz123%' },
              },
            },
          },
        ],
      });
      const json = JSON.stringify(result);
      expect(json).not.toContain('[]');
      expect(json).not.toContain('{}');
    });
  });

  describe('PHONES filter', () => {
    it('should handle CONTAINS on primaryPhoneNumber', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-phones',
          RecordFilterOperand.CONTAINS,
          '555',
          'PHONES',
          'primaryPhoneNumber',
        ),
        fieldMetadataItemById,
      });

      expect(result).toBeDefined();
    });

    it('should match the primary phone category', () => {
      expect(
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-phones',
            RecordFilterOperand.CONTAINS,
            '["MOBILE","WORK"]',
            'PHONES',
            'primaryPhoneCategory',
          ),
          fieldMetadataItemById,
        }),
      ).toEqual({
        phone: { primaryPhoneCategory: { in: ['MOBILE', 'WORK'] } },
      });
    });

    it('should keep phones without a primary category when excluding categories', () => {
      expect(
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-phones',
            RecordFilterOperand.DOES_NOT_CONTAIN,
            '["MOBILE"]',
            'PHONES',
            'primaryPhoneCategory',
          ),
          fieldMetadataItemById,
        }),
      ).toEqual({
        or: [
          { not: { phone: { primaryPhoneCategory: { in: ['MOBILE'] } } } },
          { phone: { primaryPhoneCategory: { is: 'NULL' } } },
        ],
      });
    });
  });

  describe('EMAILS filter', () => {
    it('should match an email category on any address', () => {
      expect(
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-emails',
            RecordFilterOperand.CONTAINS,
            '["WORK","HOME_OFFICE"]',
            'EMAILS',
            'categories',
          ),
          fieldMetadataItemById,
        }),
      ).toEqual({
        or: [
          { email: { categories: { like: '%"WORK"%' } } },
          { email: { categories: { like: '%"HOME\\_OFFICE"%' } } },
        ],
      });
    });

    it('should keep records without email categories when excluding a category', () => {
      expect(
        turnRecordFilterIntoRecordGqlOperationFilter({
          filterValueDependencies,
          recordFilter: makeFilter(
            'f-emails',
            RecordFilterOperand.DOES_NOT_CONTAIN,
            '["WORK"]',
            'EMAILS',
            'categories',
          ),
          fieldMetadataItemById,
        }),
      ).toEqual({
        and: [
          {
            or: [
              { not: { email: { categories: { like: '%"WORK"%' } } } },
              { email: { categories: { is: 'NULL' } } },
            ],
          },
        ],
      });
    });

    it('should handle CONTAINS on primaryEmail', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-emails',
          RecordFilterOperand.CONTAINS,
          'test@example.com',
          'EMAILS',
          'primaryEmail',
        ),
        fieldMetadataItemById,
      });

      expect(result).toBeDefined();
    });

    it('should use ilike on additionalEmails for CONTAINS', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-emails',
          RecordFilterOperand.CONTAINS,
          'Jane.Doe@Example.com',
          'EMAILS',
          'additionalEmails',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        email: { additionalEmails: { ilike: '%Jane.Doe@Example.com%' } },
      });
    });
  });

  describe('LINKS filter', () => {
    it('should handle CONTAINS on primaryLinkUrl', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-links',
          RecordFilterOperand.CONTAINS,
          'example.com',
          'LINKS',
          'primaryLinkUrl',
        ),
        fieldMetadataItemById,
      });

      expect(result).toBeDefined();
    });
  });

  describe('ARRAY filter', () => {
    it('should handle CONTAINS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-array',
          RecordFilterOperand.CONTAINS,
          '["item1"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toBeDefined();
    });

    it('should handle DOES_NOT_CONTAIN operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-array',
          RecordFilterOperand.DOES_NOT_CONTAIN,
          '["item1"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('not');
    });
  });

  describe('UUID filter', () => {
    it('should handle IS operand', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-uuid',
          RecordFilterOperand.IS,
          '["550e8400-e29b-41d4-a716-446655440000"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('recordId.in');
    });

    it('should handle IS_NOT operand as wrapped in', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-uuid',
          RecordFilterOperand.IS_NOT,
          '["550e8400-e29b-41d4-a716-446655440000"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        not: {
          recordId: { in: ['550e8400-e29b-41d4-a716-446655440000'] },
        },
      });
    });
  });

  describe('relation traversal', () => {
    // The dispatcher should wrap the inner filter under the relation source
    // field's GraphQL key and build it against the target field's type
    // (not the relation FK's type).
    it('should nest filter under source field name when target field is set', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: {
          ...makeFilter('f-relation', RecordFilterOperand.CONTAINS, 'Acme'),
          relationTargetFieldMetadataId: 'f-text',
        } as RecordFilter,
        fieldMetadataItemById,
      });

      expect(result).toEqual({ company: { name: { ilike: '%Acme%' } } });
    });

    // If the target field is no longer resolvable (e.g. it was
    // deleted from the workspace), dropping the filter is the safe path —
    // the alternative would silently interpret the text value as a UUID
    // list against the relation FK.
    it('should return undefined when target field is not found', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: {
          ...makeFilter('f-relation', RecordFilterOperand.CONTAINS, 'Acme'),
          relationTargetFieldMetadataId: 'nonexistent-target',
        } as RecordFilter,
        fieldMetadataItemById,
      });

      expect(result).toBeUndefined();
    });

    // Emptiness operands must check the target column on the related
    // object rather than the FK column on the source record.
    it('should apply IS_EMPTY against the target field, not the relation FK', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: {
          ...makeFilter('f-relation', RecordFilterOperand.IS_EMPTY, ''),
          relationTargetFieldMetadataId: 'f-text',
        } as RecordFilter,
        fieldMetadataItemById,
      });

      // Without traversal, the RELATION case would have produced a filter
      // on `companyId`; here we expect the emptiness check to fall on
      // `company.name` instead.
      expect(result).toEqual({
        company: { or: [{ name: { ilike: '' } }, { name: { is: 'NULL' } }] },
      });
    });

    // The target field's per-type switch must run, so number/select/etc.
    // targets behave like a direct filter on that field — verified here
    // with a SELECT target.
    it('should dispatch to target type switch (SELECT target)', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: {
          ...makeFilter('f-relation', RecordFilterOperand.IS, '["ACTIVE"]'),
          relationTargetFieldMetadataId: 'f-select',
        } as RecordFilter,
        fieldMetadataItemById,
      });

      expect(result).toEqual({ company: { status: { in: ['ACTIVE'] } } });
    });

    // Without a relationTargetFieldMetadataId the dispatcher must fall
    // through to the direct builder — preserving the filter-by-record-id
    // behaviour on the relation FK.
    it('should keep relation filter-by-id behaviour when no target field is set', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: makeFilter(
          'f-relation',
          RecordFilterOperand.IS,
          '["550e8400-e29b-41d4-a716-446655440000"]',
        ),
        fieldMetadataItemById,
      });

      expect(result).toHaveProperty('companyId.in');
    });

    // A relation leaf compiles to a single-hop FK compare on the joined table
    // (company.accountOwnerId), not a second-hop `company.accountOwner.<field>`.
    it('should resolve a relation target field to its foreign key', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies,
        recordFilter: {
          ...makeFilter(
            'f-relation',
            RecordFilterOperand.IS,
            '["550e8400-e29b-41d4-a716-446655440000"]',
            'RELATION',
          ),
          relationTargetFieldMetadataId: 'f-relation-account-owner',
        } as RecordFilter,
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        company: {
          accountOwnerId: { in: ['550e8400-e29b-41d4-a716-446655440000'] },
        },
      });
    });

    // "= me" (the current workspace member) resolves into that same FK compare.
    it('should resolve a relation target field set to the current workspace member', () => {
      const result = turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies: {
          ...filterValueDependencies,
          currentWorkspaceMemberId: '11111111-1111-4111-8111-111111111111',
        },
        recordFilter: {
          ...makeFilter(
            'f-relation',
            RecordFilterOperand.IS,
            JSON.stringify({
              isCurrentWorkspaceMemberSelected: true,
              selectedRecordIds: [],
            }),
            'RELATION',
          ),
          relationTargetFieldMetadataId: 'f-relation-account-owner',
        } as RecordFilter,
        fieldMetadataItemById,
      });

      expect(result).toEqual({
        company: {
          accountOwnerId: { in: ['11111111-1111-4111-8111-111111111111'] },
        },
      });
    });
  });
});

describe('turnRecordFilterIntoRecordGqlOperationFilter - traversed morph relations', () => {
  const CURRENT_CLIENT_ID = '11111111-1111-4111-8111-111111111111';

  const morphFrom = {
    id: 'f-from-morph',
    name: 'from',
    type: FieldMetadataType.MORPH_RELATION,
    label: 'From',
    relation: { sourceObjectMetadata: { id: 'o-transaction' } },
    morphRelations: [
      {
        type: RelationType.MANY_TO_ONE,
        targetObjectMetadata: {
          id: 'o-wallet',
          nameSingular: 'wallet',
          namePlural: 'wallets',
        },
      },
      {
        type: RelationType.MANY_TO_ONE,
        targetObjectMetadata: {
          id: 'o-trading-account',
          nameSingular: 'tradingAccount',
          namePlural: 'tradingAccounts',
        },
      },
    ],
  };

  const plainFrom = {
    id: 'f-from-plain',
    name: 'from',
    type: FieldMetadataType.RELATION,
    label: 'From',
    relation: { sourceObjectMetadata: { id: 'o-transaction' } },
  };

  const tradingAccountClient = {
    id: 'f-trading-account-client',
    name: 'client',
    type: FieldMetadataType.RELATION,
    label: 'Client',
    relation: { sourceObjectMetadata: { id: 'o-trading-account' } },
  };

  const traversedFieldMetadataItemById = new Map<string, FieldShared>([
    [morphFrom.id, morphFrom],
    [plainFrom.id, plainFrom],
    [tradingAccountClient.id, tradingAccountClient],
  ]);

  const makeTraversedFilter = (fieldMetadataId: string) =>
    ({
      id: 'test-filter',
      fieldMetadataId,
      value: JSON.stringify({
        selectedRecordIds: [],
        isCurrentRecordSelected: true,
      }),
      type: 'RELATION',
      operand: RecordFilterOperand.IS,
      relationTargetFieldMetadataId: tradingAccountClient.id,
    }) as RecordFilter;

  const clientPageDependencies = {
    timeZone: 'UTC',
    currentRecord: {
      id: CURRENT_CLIENT_ID,
      objectMetadataNameSingular: 'client',
    },
  };

  it('should scope a traversed filter through a plain relation', () => {
    const result = turnRecordFilterIntoRecordGqlOperationFilter({
      filterValueDependencies: clientPageDependencies,
      recordFilter: makeTraversedFilter(plainFrom.id),
      fieldMetadataItemById: traversedFieldMetadataItemById,
    });

    expect(result).toEqual({
      from: { clientId: { in: [CURRENT_CLIENT_ID] } },
    });
  });

  it('should scope a traversed filter through the morph branch the traversal continues from', () => {
    const result = turnRecordFilterIntoRecordGqlOperationFilter({
      filterValueDependencies: clientPageDependencies,
      recordFilter: makeTraversedFilter(morphFrom.id),
      fieldMetadataItemById: traversedFieldMetadataItemById,
    });

    expect(result).toEqual({
      fromTradingAccount: { clientId: { in: [CURRENT_CLIENT_ID] } },
    });
  });

  it('should throw when no morph branch targets the traversed object', () => {
    const unrelatedTargetField = {
      id: 'f-unrelated',
      name: 'owner',
      type: FieldMetadataType.RELATION,
      label: 'Owner',
      relation: { sourceObjectMetadata: { id: 'o-invoice' } },
    };

    expect(() =>
      turnRecordFilterIntoRecordGqlOperationFilter({
        filterValueDependencies: clientPageDependencies,
        recordFilter: {
          ...makeTraversedFilter(morphFrom.id),
          relationTargetFieldMetadataId: unrelatedTargetField.id,
        } as RecordFilter,
        fieldMetadataItemById: new Map<string, FieldShared>([
          ...traversedFieldMetadataItemById,
          [unrelatedTargetField.id, unrelatedTargetField],
        ]),
      }),
    ).toThrow('No morph relation on field from targets the traversed object');
  });
});
