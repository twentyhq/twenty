import { FieldMetadataType, RelationType, ViewFilterOperand } from '@/types';
import { getEmptyRecordGqlOperationFilter } from '@/utils/filter/utils/getEmptyRecordGqlOperationFilter';
import { type RecordFilter } from '@/utils';

const makeParams = (
  fieldType: FieldMetadataType,
  operand: ViewFilterOperand = ViewFilterOperand.IS_EMPTY,
  subFieldName?: string,
) => ({
  operand,
  correspondingField: { id: 'f1', name: 'testField', type: fieldType },
  recordFilter: {
    id: '1',
    fieldMetadataId: 'f1',
    value: '',
    type: 'TEXT' as any,
    operand,
    subFieldName,
  } as RecordFilter,
});

const MORPH_RELATION_FIELD = {
  id: 'f1',
  name: 'owner',
  type: FieldMetadataType.MORPH_RELATION,
  morphRelations: [
    {
      type: RelationType.MANY_TO_ONE,
      targetObjectMetadata: {
        id: 'company-id',
        nameSingular: 'company',
        namePlural: 'companies',
      },
    },
    {
      type: RelationType.MANY_TO_ONE,
      targetObjectMetadata: {
        id: 'person-id',
        nameSingular: 'person',
        namePlural: 'people',
      },
    },
  ],
};

describe('getEmptyRecordGqlOperationFilter', () => {
  describe('IS_EMPTY operand', () => {
    it('should handle TEXT type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.TEXT),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle NUMBER type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.NUMBER),
      );

      expect(result).toEqual({
        testField: { is: 'NULL' },
      });
    });

    it('should handle DATE type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.DATE),
      );

      expect(result).toEqual({
        testField: { is: 'NULL' },
      });
    });

    it('should handle DATE_TIME type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.DATE_TIME),
      );

      expect(result).toEqual({
        testField: { is: 'NULL' },
      });
    });

    it('should handle SELECT type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.SELECT),
      );

      expect(result).toEqual({
        testField: { is: 'NULL' },
      });
    });

    it('should handle MULTI_SELECT type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.MULTI_SELECT),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle RATING type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.RATING),
      );

      expect(result).toEqual({
        testField: { is: 'NULL' },
      });
    });

    it('should handle RELATION type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.RELATION),
      );

      expect(result).toEqual({
        testFieldId: { is: 'NULL' },
      });
    });

    it('should check every target join column for MORPH_RELATION type', () => {
      const result = getEmptyRecordGqlOperationFilter({
        ...makeParams(FieldMetadataType.MORPH_RELATION),
        correspondingField: MORPH_RELATION_FIELD,
      });

      expect(result).toEqual({
        and: [
          { ownerCompanyId: { is: 'NULL' } },
          { ownerPersonId: { is: 'NULL' } },
        ],
      });
    });

    it('should check its own join column for a MORPH_RELATION target without morph relations', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.MORPH_RELATION),
      );

      expect(result).toEqual({
        testFieldId: { is: 'NULL' },
      });
    });

    it('should handle UUID type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.UUID),
      );

      expect(result).toEqual({
        testField: { is: 'NULL' },
      });
    });

    it('should handle CURRENCY type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.CURRENCY),
      );

      expect(result).toHaveProperty('or');
    });

    it('should check amountMicros for the CURRENCY amountMicros sub-field', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.CURRENCY,
          ViewFilterOperand.IS_EMPTY,
          'amountMicros',
        ),
      );

      expect(result).toEqual({
        or: [{ testField: { amountMicros: { is: 'NULL' } } }],
      });
    });

    it('should check currencyCode for the CURRENCY currencyCode sub-field', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.CURRENCY,
          ViewFilterOperand.IS_EMPTY,
          'currencyCode',
        ),
      );

      expect(result).toEqual({
        or: [{ testField: { currencyCode: { is: 'NULL' } } }],
      });
    });

    it('should handle ACTOR type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.ACTOR),
      );

      expect(result).toHaveProperty('or');
    });

    it('should check workspaceMemberId for the ACTOR workspaceMemberId sub-field', () => {
      expect(
        getEmptyRecordGqlOperationFilter(
          makeParams(
            FieldMetadataType.ACTOR,
            ViewFilterOperand.IS_EMPTY,
            'workspaceMemberId',
          ),
        ),
      ).toEqual({ testField: { workspaceMemberId: { is: 'NULL' } } });
      expect(
        getEmptyRecordGqlOperationFilter(
          makeParams(
            FieldMetadataType.ACTOR,
            ViewFilterOperand.IS_NOT_EMPTY,
            'workspaceMemberId',
          ),
        ),
      ).toEqual({ not: { testField: { workspaceMemberId: { is: 'NULL' } } } });
    });

    it('should handle ARRAY type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.ARRAY),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle RAW_JSON type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.RAW_JSON),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle FILES type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.FILES),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle FULL_NAME type without subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.FULL_NAME),
      );

      expect(result).toHaveProperty('and');
    });

    it('should handle FULL_NAME type with subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.FULL_NAME,
          ViewFilterOperand.IS_EMPTY,
          'firstName',
        ),
      );

      expect(result).toHaveProperty('or');
    });

    it('should only check the name for ICON type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.ICON),
      );

      expect(result).toEqual({
        and: [
          {
            or: [
              { testField: { name: { is: 'NULL' } } },
              { testField: { name: { ilike: '' } } },
            ],
          },
        ],
      });
    });

    it.each(['color', 'backgroundColor'])(
      'should check the %s subfield for ICON type',
      (subFieldName) => {
        const result = getEmptyRecordGqlOperationFilter(
          makeParams(
            FieldMetadataType.ICON,
            ViewFilterOperand.IS_EMPTY,
            subFieldName,
          ),
        );

        expect(result).toEqual({
          and: [
            {
              or: [
                { testField: { [subFieldName]: { is: 'NULL' } } },
                { testField: { [subFieldName]: { ilike: '' } } },
              ],
            },
          ],
        });
      },
    );

    it('should check the icon, the emoji and the image for AVATAR type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.AVATAR),
      );

      expect(result).toEqual({
        and: [
          {
            or: [
              { testField: { iconName: { is: 'NULL' } } },
              { testField: { iconName: { ilike: '' } } },
            ],
          },
          {
            or: [
              { testField: { emoji: { is: 'NULL' } } },
              { testField: { emoji: { ilike: '' } } },
            ],
          },
          {
            or: [
              { testField: { files: { is: 'NULL' } } },
              { testField: { files: { like: '[]' } } },
            ],
          },
        ],
      });
    });

    it('should check only the targeted subfield for AVATAR type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.AVATAR,
          ViewFilterOperand.IS_EMPTY,
          'iconColor',
        ),
      );

      expect(result).toEqual({
        and: [
          {
            or: [
              { testField: { iconColor: { is: 'NULL' } } },
              { testField: { iconColor: { ilike: '' } } },
            ],
          },
        ],
      });
    });

    it('should handle PHONES type without subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.PHONES),
      );

      expect(result).toHaveProperty('and');
    });

    it('should handle PHONES type with primaryPhoneNumber subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.PHONES,
          ViewFilterOperand.IS_EMPTY,
          'primaryPhoneNumber',
        ),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle PHONES type with additionalPhones subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.PHONES,
          ViewFilterOperand.IS_EMPTY,
          'additionalPhones',
        ),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle ADDRESS type without subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.ADDRESS),
      );

      expect(result).toHaveProperty('and');
      expect((result as any).and).toHaveLength(6);
    });

    it('should handle ADDRESS type with subfield', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.ADDRESS,
          ViewFilterOperand.IS_EMPTY,
          'addressCity',
        ),
      );

      expect(result).toHaveProperty('or');
    });

    it('should handle LINKS type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.LINKS),
      );

      expect(result).toHaveProperty('and');
    });

    it('should handle EMAILS type', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.EMAILS),
      );

      expect(result).toHaveProperty('and');
    });
  });

  describe('IS_NOT_EMPTY operand', () => {
    it('should wrap filter in not for IS_NOT_EMPTY', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(FieldMetadataType.TEXT, ViewFilterOperand.IS_NOT_EMPTY),
      );

      expect(result).toHaveProperty('not');
    });

    it('should match a record with any target set for MORPH_RELATION type', () => {
      const result = getEmptyRecordGqlOperationFilter({
        ...makeParams(
          FieldMetadataType.MORPH_RELATION,
          ViewFilterOperand.IS_NOT_EMPTY,
        ),
        correspondingField: MORPH_RELATION_FIELD,
      });

      expect(result).toEqual({
        not: {
          and: [
            { ownerCompanyId: { is: 'NULL' } },
            { ownerPersonId: { is: 'NULL' } },
          ],
        },
      });
    });

    it('should negate the currencyCode check for the CURRENCY currencyCode sub-field', () => {
      const result = getEmptyRecordGqlOperationFilter(
        makeParams(
          FieldMetadataType.CURRENCY,
          ViewFilterOperand.IS_NOT_EMPTY,
          'currencyCode',
        ),
      );

      expect(result).toEqual({
        not: { or: [{ testField: { currencyCode: { is: 'NULL' } } }] },
      });
    });
  });
});
