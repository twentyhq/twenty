import { ViewFilterOperand } from 'twenty-shared/types';

import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';

describe('validatePageLayoutFilterDefaultValue', () => {
  it.each([null, undefined])(
    'accepts an empty default (%s)',
    (defaultValue) => {
      expect(
        validatePageLayoutFilterDefaultValue({ type: 'DATE', defaultValue }),
      ).toEqual([]);
    },
  );

  it('accepts a date range', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        type: 'DATE',
        defaultValue: {
          operand: ViewFilterOperand.IS_BETWEEN,
          value: '{"start":"2026-12-01","end":"2026-12-31"}',
        },
      }),
    ).toEqual([]);
  });

  it.each([ViewFilterOperand.IS_BEFORE, ViewFilterOperand.IS_AFTER])(
    'accepts date-only and timestamp boundaries for %s',
    (operand) => {
      expect(
        validatePageLayoutFilterDefaultValue({
          type: 'DATE',
          defaultValue: { operand, value: '2026-12-04' },
        }),
      ).toEqual([]);
      expect(
        validatePageLayoutFilterDefaultValue({
          type: 'DATE',
          defaultValue: {
            operand,
            value: '2026-12-04T09:00:00Z',
          },
        }),
      ).toEqual([]);
    },
  );

  it('rejects an operand incompatible with dates', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        type: 'DATE',
        defaultValue: {
          operand: ViewFilterOperand.CONTAINS,
          value: 'Acme',
        },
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
        type: 'DATE',
        defaultValue: {
          operand: ViewFilterOperand.IS_RELATIVE,
          value: 'PAST_7_DAY',
        },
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
        type: 'DATE',
        defaultValue: {
          operand: ViewFilterOperand.IS_BETWEEN,
          value: '{"start":"2026-12-31","end":"2026-12-01"}',
        },
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });

  it.each([ViewFilterOperand.IS, ViewFilterOperand.IS_NOT])(
    'accepts select options for %s',
    (operand) => {
      expect(
        validatePageLayoutFilterDefaultValue({
          type: 'SELECT',
          defaultValue: { operand, value: '["PROPOSAL","NEGOTIATION"]' },
        }),
      ).toEqual([]);
    },
  );

  it.each([
    ViewFilterOperand.IS_EMPTY,
    ViewFilterOperand.CONTAINS,
    ViewFilterOperand.IS_BETWEEN,
  ])('rejects the %s operand on a select filter', (operand) => {
    expect(
      validatePageLayoutFilterDefaultValue({
        type: 'SELECT',
        defaultValue: { operand, value: '["PROPOSAL"]' },
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });

  it('rejects a select value that is not a list of options', () => {
    expect(
      validatePageLayoutFilterDefaultValue({
        type: 'SELECT',
        defaultValue: { operand: ViewFilterOperand.IS, value: 'PROPOSAL' },
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });
});
