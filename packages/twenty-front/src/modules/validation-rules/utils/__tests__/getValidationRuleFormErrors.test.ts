import { FieldMetadataType } from 'twenty-shared/types';

import { getValidationRuleFormErrors } from '@/validation-rules/utils/getValidationRuleFormErrors';

const FIELDS = [
  {
    name: 'stage',
    type: FieldMetadataType.SELECT,
    universalIdentifier: 'stage',
  },
];

const VALID_VALUES = {
  name: 'No won deals yet',
  description: null,
  icon: 'IconListCheck',
  expression: 'stage != "WON"',
  message: 'Deals cannot be won yet',
  errorFieldMetadataId: null,
};

describe('getValidationRuleFormErrors', () => {
  it('should accept a compiling expression with a name and a message', () => {
    expect(
      getValidationRuleFormErrors({ values: VALID_VALUES, fields: FIELDS }),
    ).toEqual([]);
  });

  it('should refuse a blank name', () => {
    expect(
      getValidationRuleFormErrors({
        values: { ...VALID_VALUES, name: '  ' },
        fields: FIELDS,
      }).map(({ field }) => field),
    ).toEqual(['name']);
  });

  it('should refuse a blank message', () => {
    expect(
      getValidationRuleFormErrors({
        values: { ...VALID_VALUES, message: '  ' },
        fields: FIELDS,
      }).map(({ field }) => field),
    ).toEqual(['message']);
  });

  it('should refuse an expression that does not compile', () => {
    expect(
      getValidationRuleFormErrors({
        values: { ...VALID_VALUES, expression: 'stag != "WON"' },
        fields: FIELDS,
      }).map(({ field }) => field),
    ).toEqual(['expression']);
  });
});
