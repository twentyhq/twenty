import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { getConditionalAvailabilityFilterOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterOperators';
import { type ExpressionFieldNode } from 'twenty-shared/expression';
import { FieldMetadataType } from 'twenty-shared/types';
import { IconUser } from 'twenty-ui/icon';

const FIELD: ExpressionFieldNode = {
  type: 'FIELD',
  record: 'currentRecord',
  fieldUniversalIdentifier: 'field-universal-identifier',
};

const buildFilterFields = (
  fieldType?: FieldMetadataType,
): ConditionalAvailabilityFilterField[] => [
  {
    key: 'field-universal-identifier',
    variable: 'currentRecord',
    field: FIELD,
    fieldType,
    sectionLabel: 'Company',
    label: 'Field',
    Icon: IconUser,
    options: [],
  },
];

describe('getConditionalAvailabilityFilterOperators', () => {
  it.each([
    { fieldType: FieldMetadataType.TEXT, operators: ['is', 'isNot'] },
    { fieldType: FieldMetadataType.BOOLEAN, operators: ['is'] },
    { fieldType: FieldMetadataType.DATE, operators: ['is'] },
    {
      fieldType: FieldMetadataType.NUMBER,
      operators: ['is', 'isNot', 'greaterThanOrEqual', 'lessThanOrEqual'],
    },
    {
      fieldType: FieldMetadataType.CURRENCY,
      operators: ['is', 'isNot', 'greaterThanOrEqual', 'lessThanOrEqual'],
    },
  ])(
    'should give a $fieldType field the operators of its type',
    ({ fieldType, operators }) => {
      expect(
        getConditionalAvailabilityFilterOperators({
          filterFields: buildFilterFields(fieldType),
          filter: { variable: 'currentRecord', field: FIELD },
        }),
      ).toEqual(operators);
    },
  );

  it('should give a field without a field type the operators of its variable', () => {
    expect(
      getConditionalAvailabilityFilterOperators({
        filterFields: buildFilterFields(),
        filter: { variable: 'currentRecord', field: FIELD },
      }),
    ).toEqual(['is', 'isNot', 'isAnyOf', 'isNoneOf']);
  });
});
