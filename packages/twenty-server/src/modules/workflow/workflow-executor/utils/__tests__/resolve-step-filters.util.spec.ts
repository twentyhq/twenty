import { type StepFilter, ViewFilterOperand } from 'twenty-shared/types';

import { resolveStepFilters } from 'src/modules/workflow/workflow-executor/utils/resolve-step-filters.util';

const CONTEXT = {
  trigger: {
    properties: {
      after: {
        name: 'Big deal',
        amount: { amountMicros: 80000000000, currencyCode: 'USD' },
      },
    },
  },
};

const buildStepFilter = (stepFilter: Partial<StepFilter>): StepFilter => ({
  id: 'filter-1',
  type: 'CURRENCY',
  stepOutputKey: '{{trigger.properties.after.amount.amountMicros}}',
  operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
  value: '50000000000',
  stepFilterGroupId: 'group-1',
  compositeFieldSubFieldName: 'amountMicros',
  ...stepFilter,
});

const resolveLeftOperand = (stepFilter: Partial<StepFilter>) =>
  resolveStepFilters({
    stepFilters: [buildStepFilter(stepFilter)],
    context: CONTEXT,
  })[0].leftOperand;

describe('resolveStepFilters', () => {
  it('resolves a key that points at the sub-field', () => {
    expect(resolveLeftOperand({})).toBe(80000000000);
  });

  it('reads the named sub-field when the key points at the composite field', () => {
    expect(
      resolveLeftOperand({
        stepOutputKey: '{{trigger.properties.after.amount}}',
      }),
    ).toBe(80000000000);
  });

  it('keeps the whole value when no sub-field is named', () => {
    expect(
      resolveLeftOperand({
        stepOutputKey: '{{trigger.properties.after.amount}}',
        compositeFieldSubFieldName: undefined,
      }),
    ).toEqual({ amountMicros: 80000000000, currencyCode: 'USD' });
  });

  it('keeps a value that is not an object', () => {
    expect(
      resolveLeftOperand({
        type: 'TEXT',
        stepOutputKey: '{{trigger.properties.after.name}}',
      }),
    ).toBe('Big deal');
  });
});
