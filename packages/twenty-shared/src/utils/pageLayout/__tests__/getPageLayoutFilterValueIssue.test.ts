import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { getPageLayoutFilterValueIssue } from '@/utils/pageLayout/getPageLayoutFilterValueIssue';

const RECORD_ID = '20202020-0687-4c41-b707-ed1bfca972a7';
const ME_VALUE = JSON.stringify({
  isCurrentWorkspaceMemberSelected: true,
  selectedRecordIds: [],
});

describe('getPageLayoutFilterValueIssue', () => {
  it.each([
    { type: 'DATE', operand: ViewFilterOperand.IS, value: '2026-12-05' },
    {
      type: 'DATE',
      operand: ViewFilterOperand.IS_AFTER,
      value: '2026-12-04T09:00:00Z',
    },
    { type: 'SELECT', operand: ViewFilterOperand.IS, value: '["MEETING",""]' },
    {
      type: 'RELATION',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({ selectedRecordIds: [RECORD_ID] }),
    },
    { type: 'RELATION', operand: ViewFilterOperand.IS_EMPTY, value: '' },
    {
      type: 'NUMBER',
      operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      value: '1000',
    },
    {
      type: 'DATE',
      operand: ViewFilterOperand.IS_RELATIVE,
      value: 'PAST_30_DAY',
    },
    { type: 'TEXT', operand: ViewFilterOperand.CONTAINS, value: 'ipad' },
    {
      type: 'TEXT',
      operand: ViewFilterOperand.DOES_NOT_CONTAIN,
      value: 'ipad',
    },
    { type: 'TEXT', operand: ViewFilterOperand.IS_EMPTY, value: '' },
    { type: 'BOOLEAN', operand: ViewFilterOperand.IS, value: '' },
  ] as const)(
    'should accept $type $operand $value',
    ({ type, ...filterValue }) => {
      expect(
        getPageLayoutFilterValueIssue({ type, filterValue }),
      ).toBeUndefined();
    },
  );

  it('should reject an operand the filter type does not offer', () => {
    expect(
      getPageLayoutFilterValueIssue({
        type: 'TEXT',
        filterValue: { operand: ViewFilterOperand.IS, value: 'acme' },
      }),
    ).toMatchObject({ code: 'UNSUPPORTED_OPERAND' });
  });

  it('should reject a value the operand does not accept', () => {
    expect(
      getPageLayoutFilterValueIssue({
        type: 'NUMBER',
        filterValue: {
          operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
          value: 'a lot',
        },
      }),
    ).toMatchObject({ code: 'INVALID_VALUE' });
  });

  it.each([
    {
      code: 'VALUE_ON_EMPTINESS_OPERAND',
      filterValue: { operand: ViewFilterOperand.IS_EMPTY, value: ME_VALUE },
    },
    {
      code: 'CURRENT_RECORD_SELECTED',
      filterValue: {
        operand: ViewFilterOperand.IS,
        value: JSON.stringify({
          isCurrentRecordSelected: true,
          selectedRecordIds: [],
        }),
      },
    },
    {
      code: 'NOT_RECORD_IDS',
      filterValue: {
        operand: ViewFilterOperand.IS,
        value: JSON.stringify(['{{trigger.id}}']),
      },
    },
    {
      code: 'CURRENT_WORKSPACE_MEMBER_ON_OTHER_OBJECT',
      filterValue: { operand: ViewFilterOperand.IS, value: ME_VALUE },
      isTargetObjectWorkspaceMember: false,
    },
  ])('should reject a relation value with $code', ({ code, ...issueInput }) => {
    expect(
      getPageLayoutFilterValueIssue({ type: 'RELATION', ...issueInput }),
    ).toEqual({ code });
  });

  it('should only shape-check Me when the target object is unknown', () => {
    expect(
      getPageLayoutFilterValueIssue({
        type: 'RELATION',
        filterValue: { operand: ViewFilterOperand.IS, value: ME_VALUE },
      }),
    ).toBeUndefined();
  });
});
