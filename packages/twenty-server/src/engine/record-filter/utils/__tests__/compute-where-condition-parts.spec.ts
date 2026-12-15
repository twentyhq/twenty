import { FieldMetadataType } from 'twenty-shared/types';

import { computeWhereConditionParts } from 'src/engine/record-filter/utils/compute-where-condition-parts';

jest.mock('crypto', () => ({
  ...jest.requireActual('crypto'),
  randomBytes: () => Buffer.from('0000000000', 'hex'),
}));

describe('computeWhereConditionParts', () => {
  it('should keep a hostile key and object name inside quoted identifiers and out of the parameter name', () => {
    expect(
      computeWhereConditionParts({
        operator: 'eq',
        objectNameSingular: 'pe"rson',
        key: 'name" OR 1=1 --',
        value: 'Ada',
        fieldMetadataType: FieldMetadataType.TEXT,
      }),
    ).toEqual({
      sql: `"pe""rson"."name"" OR 1=1 --" = :nameOR110000000000`,
      params: { nameOR110000000000: 'Ada' },
    });
  });

  describe('isEmptyArray', () => {
    it.each([FieldMetadataType.ARRAY, FieldMetadataType.MULTI_SELECT])(
      'should match NULL and empty %s values when true',
      (fieldMetadataType) => {
        expect(
          computeWhereConditionParts({
            operator: 'isEmptyArray',
            objectNameSingular: 'pet',
            key: 'traits',
            value: true,
            fieldMetadataType,
          }),
        ).toEqual({
          sql: `("pet"."traits" = '{}' OR "pet"."traits" IS NULL)`,
          params: {},
        });
      },
    );

    it.each([FieldMetadataType.ARRAY, FieldMetadataType.MULTI_SELECT])(
      'should exclude NULL and empty %s values when false',
      (fieldMetadataType) => {
        expect(
          computeWhereConditionParts({
            operator: 'isEmptyArray',
            objectNameSingular: 'pet',
            key: 'traits',
            value: false,
            fieldMetadataType,
          }),
        ).toEqual({
          sql: `("pet"."traits" IS NOT NULL AND "pet"."traits" != '{}')`,
          params: {},
        });
      },
    );
  });

  describe('neq', () => {
    it.each([
      {
        description: 'should match NULL values when compared to a real value',
        key: 'jobTitle',
        value: 'Engineer',
        fieldMetadataType: FieldMetadataType.TEXT,
        expectedSql: `("person"."jobTitle" != :jobTitle0000000000 OR "person"."jobTitle" IS NULL)`,
        expectedParams: { jobTitle0000000000: 'Engineer' },
      },
      {
        description:
          'should exclude NULL values when compared to an empty value',
        key: 'jobTitle',
        value: '',
        fieldMetadataType: FieldMetadataType.TEXT,
        expectedSql: `("person"."jobTitle" != :jobTitle0000000000 AND "person"."jobTitle" IS NOT NULL)`,
        expectedParams: { jobTitle0000000000: '' },
      },
      {
        description:
          'should match NULL foreign keys when compared to a real id',
        key: 'companyId',
        value: '20202020-0000-4000-8000-000000000001',
        fieldMetadataType: FieldMetadataType.UUID,
        expectedSql: `("person"."companyId" != :companyId0000000000 OR "person"."companyId" IS NULL)`,
        expectedParams: {
          companyId0000000000: '20202020-0000-4000-8000-000000000001',
        },
      },
      {
        description: 'should match NULL dates when compared to a real date',
        key: 'createdAt',
        value: '2026-01-01T00:00:00.000Z',
        fieldMetadataType: FieldMetadataType.DATE_TIME,
        expectedSql: `("person"."createdAt" < :createdAt0000000000 OR "person"."createdAt" >= :createdAt0000000000::timestamptz + interval '1 millisecond' OR "person"."createdAt" IS NULL)`,
        expectedParams: { createdAt0000000000: '2026-01-01T00:00:00.000Z' },
      },
      {
        description: 'should exclude NULL text values when compared to null',
        key: 'jobTitle',
        value: null,
        fieldMetadataType: FieldMetadataType.TEXT,
        expectedSql: `("person"."jobTitle" != :jobTitle0000000000 AND "person"."jobTitle" IS NOT NULL)`,
        expectedParams: { jobTitle0000000000: '' },
      },
      {
        description: 'should match set foreign keys when compared to null',
        key: 'companyId',
        value: null,
        fieldMetadataType: FieldMetadataType.UUID,
        expectedSql: `"person"."companyId" IS NOT NULL`,
        expectedParams: {},
      },
      {
        description: 'should match set dates when compared to null',
        key: 'createdAt',
        value: null,
        fieldMetadataType: FieldMetadataType.DATE_TIME,
        expectedSql: `"person"."createdAt" IS NOT NULL`,
        expectedParams: {},
      },
    ])(
      '$description',
      ({ key, value, fieldMetadataType, expectedSql, expectedParams }) => {
        expect(
          computeWhereConditionParts({
            operator: 'neq',
            objectNameSingular: 'person',
            key,
            value,
            fieldMetadataType,
          }),
        ).toEqual({
          sql: expectedSql,
          params: expectedParams,
        });
      },
    );
  });

  describe('DATE_TIME precision', () => {
    it.each([
      '2020-01-01 00:00:00.1239+00',
      '2020-01-01T00:00:00.123900Z',
      '2020-01-01T00:00:00.123Z',
    ])('uses exact cursor comparisons for %s', (value) => {
      const condition = {
        objectNameSingular: 'person',
        key: 'createdAt',
        value,
        fieldMetadataType: FieldMetadataType.DATE_TIME,
      };

      expect(
        computeWhereConditionParts({
          ...condition,
          operator: 'gtStrict',
        }),
      ).toEqual({
        sql: `"person"."createdAt" > :createdAt0000000000`,
        params: { createdAt0000000000: value },
      });
      expect(
        computeWhereConditionParts({
          ...condition,
          operator: 'eqStrict',
        }),
      ).toEqual({
        sql: `"person"."createdAt" = :createdAt0000000000`,
        params: { createdAt0000000000: value },
      });
      expect(
        computeWhereConditionParts({ ...condition, operator: 'gt' }),
      ).toEqual({
        sql: `"person"."createdAt" >= :createdAt0000000000::timestamptz + interval '1 millisecond'`,
        params: { createdAt0000000000: value },
      });
      expect(
        computeWhereConditionParts({ ...condition, operator: 'eq' }),
      ).toEqual({
        sql: `("person"."createdAt" >= :createdAt0000000000 AND "person"."createdAt" < :createdAt0000000000::timestamptz + interval '1 millisecond')`,
        params: { createdAt0000000000: value },
      });
    });
  });

  describe('keyset cursor operators', () => {
    it.each([
      ['gtStrict', '>'],
      ['ltStrict', '<'],
    ])(
      'should compare a TEXT column in its ORDER BY collation with %s',
      (operator, sqlOperator) => {
        expect(
          computeWhereConditionParts({
            operator,
            objectNameSingular: 'company',
            key: 'name',
            value: 'Acme',
            fieldMetadataType: FieldMetadataType.TEXT,
          }),
        ).toEqual({
          sql: `"company"."name" COLLATE "en-x-icu" ${sqlOperator} :name0000000000`,
          params: { name0000000000: 'Acme' },
        });
      },
    );

    it('should compare a TEXT sub-field of a composite in its ORDER BY collation', () => {
      expect(
        computeWhereConditionParts({
          operator: 'gtStrict',
          objectNameSingular: 'person',
          key: 'nameFirstName',
          subFieldKey: 'firstName',
          value: 'Ada',
          fieldMetadataType: FieldMetadataType.FULL_NAME,
          subFieldMetadataType: FieldMetadataType.TEXT,
        }),
      ).toEqual({
        sql: `"person"."nameFirstName" COLLATE "en-x-icu" > :nameFirstName0000000000`,
        params: { nameFirstName0000000000: 'Ada' },
      });
    });

    it('should leave the user-facing lt filter and non-text columns uncollated', () => {
      expect(
        computeWhereConditionParts({
          operator: 'lt',
          objectNameSingular: 'company',
          key: 'name',
          value: 'Acme',
          fieldMetadataType: FieldMetadataType.TEXT,
        }),
      ).toEqual({
        sql: `"company"."name" < :name0000000000`,
        params: { name0000000000: 'Acme' },
      });
      expect(
        computeWhereConditionParts({
          operator: 'ltStrict',
          objectNameSingular: 'company',
          key: 'employees',
          value: 10,
          fieldMetadataType: FieldMetadataType.NUMBER,
        }),
      ).toEqual({
        sql: `"company"."employees" < :employees0000000000`,
        params: { employees0000000000: 10 },
      });
    });
  });
});
