import { ViewFilterOperand } from 'twenty-shared/types';

import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';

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

  it.each([ViewFilterOperand.IS_BEFORE, ViewFilterOperand.IS_AFTER])(
    'accepts date-only and timestamp boundaries for %s',
    (operand) => {
      expect(
        validatePageLayoutFilterDefaultValue({ operand, value: '2026-12-04' }),
      ).toEqual([]);
      expect(
        validatePageLayoutFilterDefaultValue({
          operand,
          value: '2026-12-04T09:00:00Z',
        }),
      ).toEqual([]);
    },
  );

  it('rejects an operand incompatible with dates', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        operand: ViewFilterOperand.CONTAINS,
        value: 'Acme',
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });

  it('rejects a relative date', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        operand: ViewFilterOperand.IS_RELATIVE,
        value: 'PAST_7_DAY',
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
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
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });
});
