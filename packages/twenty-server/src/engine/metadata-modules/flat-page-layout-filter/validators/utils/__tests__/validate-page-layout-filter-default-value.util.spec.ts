import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';

import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';

describe('validatePageLayoutFilterDefaultValue', () => {
  it('should accept a null default value', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        defaultValue: null,
        fieldMetadataType: FieldMetadataType.TEXT,
      }),
    ).toEqual([]);
  });

  it('should accept an operand and a value supported by the source field', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        defaultValue: { operand: ViewFilterOperand.CONTAINS, value: 'Acme' },
        fieldMetadataType: FieldMetadataType.TEXT,
      }),
    ).toEqual([]);
  });

  it('should accept an operand that expects no value', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        defaultValue: { operand: ViewFilterOperand.IS_NOT_EMPTY, value: '' },
        fieldMetadataType: FieldMetadataType.NUMBER,
      }),
    ).toEqual([]);
  });

  it('should reject a value that is not a string', () => {
    const errors = validatePageLayoutFilterDefaultValue({
      defaultValue: {
        operand: ViewFilterOperand.IS,
        value: 42,
      } as unknown as PageLayoutFilterDefaultValue,
      fieldMetadataType: FieldMetadataType.NUMBER,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
    expect(errors[0].value).toBe(42);
  });

  it('should reject an operand the source field does not support', () => {
    const errors = validatePageLayoutFilterDefaultValue({
      defaultValue: {
        operand: ViewFilterOperand.IS_AFTER,
        value: '2024-01-01T00:00:00.000Z',
      },
      fieldMetadataType: FieldMetadataType.TEXT,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
    );
    expect(errors[0].message).toContain(
      'Operand "IS_AFTER" is not supported on field type "TEXT"',
    );
  });

  it('should reject a value that is not valid for its operand', () => {
    const errors = validatePageLayoutFilterDefaultValue({
      defaultValue: { operand: ViewFilterOperand.IS, value: 'not-a-number' },
      fieldMetadataType: FieldMetadataType.NUMBER,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
    );
    expect(errors[0].message).toContain(
      'Value "not-a-number" is not valid for operand "IS" on field type "NUMBER"',
    );
  });
});
