import { ViewFilterOperand } from 'twenty-shared/types';

import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';

describe('validatePageLayoutFilterDefaultValue', () => {
  it.each([null, undefined])(
    'accepts an empty default (%s)',
    (defaultValue) => {
      expect(validatePageLayoutFilterDefaultValue(defaultValue)).toEqual([]);
    },
  );

  it('accepts a date range', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        operand: ViewFilterOperand.IS_BETWEEN,
        value: '{"start":"2026-12-01","end":"2026-12-31"}',
      }),
    ).toEqual([]);
  });

  it('rejects an operand incompatible with dates', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        operand: ViewFilterOperand.CONTAINS,
        value: 'Acme',
      }),
    ).toEqual([
      expect.objectContaining({
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      }),
    ]);
  });

  it('rejects reversed date bounds', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        operand: ViewFilterOperand.IS_BETWEEN,
        value: '{"start":"2026-12-31","end":"2026-12-01"}',
      }),
    ).toEqual([
      expect.objectContaining({
        code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
      }),
    ]);
  });
});
