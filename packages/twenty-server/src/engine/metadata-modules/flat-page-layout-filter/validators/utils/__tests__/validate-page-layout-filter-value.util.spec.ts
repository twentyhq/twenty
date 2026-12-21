import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { validatePageLayoutFilterValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-value.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';

describe('validatePageLayoutFilterValue', () => {
  it.each([null, undefined])('accepts an empty default (%s)', (filterValue) => {
    expect(
      validatePageLayoutFilterValue({ type: 'DATE', filterValue }),
    ).toEqual([]);
  });

  it('accepts a date range', () => {
    expect(
      validatePageLayoutFilterValue({
        type: 'DATE',
        filterValue: {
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
        validatePageLayoutFilterValue({
          type: 'DATE',
          filterValue: { operand, value: '2026-12-04' },
        }),
      ).toEqual([]);
      expect(
        validatePageLayoutFilterValue({
          type: 'DATE',
          filterValue: {
            operand,
            value: '2026-12-04T09:00:00Z',
          },
        }),
      ).toEqual([]);
    },
  );

  it('rejects an operand incompatible with dates', () => {
    expect(
      validatePageLayoutFilterValue({
        type: 'DATE',
        filterValue: {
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

  it('accepts a relative date', () => {
    expect(
      validatePageLayoutFilterValue({
        type: 'DATE',
        filterValue: {
          operand: ViewFilterOperand.IS_RELATIVE,
          value: 'PAST_7_DAY',
        },
      }),
    ).toEqual([]);
  });

  it('rejects reversed date bounds', () => {
    expect(
      validatePageLayoutFilterValue({
        type: 'DATE',
        filterValue: {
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
        validatePageLayoutFilterValue({
          type: 'SELECT',
          filterValue: { operand, value: '["PROPOSAL","NEGOTIATION"]' },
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
      validatePageLayoutFilterValue({
        type: 'SELECT',
        filterValue: { operand, value: '["PROPOSAL"]' },
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });

  it('rejects a select value that is not a list of options', () => {
    expect(
      validatePageLayoutFilterValue({
        type: 'SELECT',
        filterValue: { operand: ViewFilterOperand.IS, value: 'PROPOSAL' },
      }),
    ).toEqual([
      expect.objectContaining({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      }),
    ]);
  });

  describe('relation values', () => {
    const ME_VALUE = JSON.stringify({
      isCurrentWorkspaceMemberSelected: true,
      selectedRecordIds: [],
    });
    const workspaceMemberObject = {
      universalIdentifier: STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    };
    const companyObject = {
      universalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
    };

    it.each([ViewFilterOperand.IS_EMPTY, ViewFilterOperand.IS_NOT_EMPTY])(
      'accepts %s without a value',
      (operand) => {
        expect(
          validatePageLayoutFilterValue({
            type: 'RELATION',
            filterValue: { operand, value: '' },
          }),
        ).toEqual([]);
      },
    );

    it.each([
      { title: 'Me', value: ME_VALUE },
      {
        title: 'chosen records',
        value: JSON.stringify({ selectedRecordIds: [v4()] }),
      },
    ])('accepts $title on workspace members', ({ value }) => {
      expect(
        validatePageLayoutFilterValue({
          type: 'RELATION',
          filterValue: { operand: ViewFilterOperand.IS_NOT, value },
          targetFlatObjectMetadata: workspaceMemberObject,
        }),
      ).toEqual([]);
    });

    it.each([
      {
        title: 'an operand other than is or is not',
        filterValue: { operand: ViewFilterOperand.CONTAINS, value: ME_VALUE },
      },
      {
        title: 'a value that is not a record selection',
        filterValue: { operand: ViewFilterOperand.IS, value: '["PROPOSAL"]' },
      },
      {
        title: 'the current record',
        filterValue: {
          operand: ViewFilterOperand.IS,
          value: JSON.stringify({
            isCurrentRecordSelected: true,
            selectedRecordIds: [],
          }),
        },
      },
      {
        title: 'a workflow variable instead of a record id',
        filterValue: {
          operand: ViewFilterOperand.IS,
          value: JSON.stringify({ selectedRecordIds: ['{{trigger.id}}'] }),
        },
        targetFlatObjectMetadata: workspaceMemberObject,
      },
      {
        title: 'a leftover selection on an empty check',
        filterValue: { operand: ViewFilterOperand.IS_EMPTY, value: ME_VALUE },
      },
      {
        title: 'a workflow variable in the id array form',
        filterValue: {
          operand: ViewFilterOperand.IS,
          value: JSON.stringify(['{{trigger.id}}']),
        },
        targetFlatObjectMetadata: workspaceMemberObject,
      },
      {
        title: 'Me on another object',
        filterValue: { operand: ViewFilterOperand.IS, value: ME_VALUE },
        targetFlatObjectMetadata: companyObject,
      },
    ])('rejects $title', (args) => {
      expect(
        validatePageLayoutFilterValue({ type: 'RELATION', ...args }),
      ).toEqual([
        expect.objectContaining({
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        }),
      ]);
    });

    it('only shape-checks Me without the target object', () => {
      expect(
        validatePageLayoutFilterValue({
          type: 'RELATION',
          filterValue: { operand: ViewFilterOperand.IS, value: ME_VALUE },
        }),
      ).toEqual([]);
    });
  });

  describe('number values', () => {
    it.each([
      ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      ViewFilterOperand.LESS_THAN_OR_EQUAL,
      ViewFilterOperand.IS,
    ])('accepts a number for %s', (operand) => {
      expect(
        validatePageLayoutFilterValue({
          type: 'NUMBER',
          filterValue: { operand, value: '10000' },
        }),
      ).toEqual([]);
    });

    it.each([
      ViewFilterOperand.IS_NOT,
      ViewFilterOperand.IS_EMPTY,
      ViewFilterOperand.IS_NOT_EMPTY,
    ])('rejects %s', (operand) => {
      expect(
        validatePageLayoutFilterValue({
          type: 'NUMBER',
          filterValue: { operand, value: '' },
        }),
      ).toEqual([
        expect.objectContaining({
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        }),
      ]);
    });

    it('rejects a value that is not a number', () => {
      expect(
        validatePageLayoutFilterValue({
          type: 'NUMBER',
          filterValue: {
            operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
            value: '10K',
          },
        }),
      ).toEqual([
        expect.objectContaining({
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        }),
      ]);
    });
  });

  describe('text values', () => {
    it('accepts text for contains', () => {
      expect(
        validatePageLayoutFilterValue({
          type: 'TEXT',
          filterValue: { operand: ViewFilterOperand.CONTAINS, value: 'acme' },
        }),
      ).toEqual([]);
    });

    it.each([
      { operand: ViewFilterOperand.DOES_NOT_CONTAIN, value: 'acme' },
      { operand: ViewFilterOperand.IS_EMPTY, value: '' },
      { operand: ViewFilterOperand.IS_NOT_EMPTY, value: '' },
    ])('accepts $operand', (filterValue) => {
      expect(
        validatePageLayoutFilterValue({ type: 'TEXT', filterValue }),
      ).toEqual([]);
    });

    it.each([ViewFilterOperand.IS, ViewFilterOperand.IS_NOT])(
      'rejects %s',
      (operand) => {
        expect(
          validatePageLayoutFilterValue({
            type: 'TEXT',
            filterValue: { operand, value: 'acme' },
          }),
        ).toEqual([
          expect.objectContaining({
            code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
          }),
        ]);
      },
    );
  });

  describe('boolean values', () => {
    it.each(['true', 'false'])('accepts %s', (value) => {
      expect(
        validatePageLayoutFilterValue({
          type: 'BOOLEAN',
          filterValue: { operand: ViewFilterOperand.IS, value },
        }),
      ).toEqual([]);
    });

    it('rejects a value that is neither true nor false', () => {
      expect(
        validatePageLayoutFilterValue({
          type: 'BOOLEAN',
          filterValue: { operand: ViewFilterOperand.IS, value: 'yes' },
        }),
      ).toEqual([
        expect.objectContaining({
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        }),
      ]);
    });
  });
});
