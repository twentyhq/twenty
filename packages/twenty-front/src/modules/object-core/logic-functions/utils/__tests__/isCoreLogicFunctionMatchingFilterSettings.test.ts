import {
  StepLogicalOperator,
  ViewFilterOperand,
  type StepFilter,
} from 'twenty-shared/types';

import { isCoreLogicFunctionMatchingFilterSettings } from '@/object-core/logic-functions/utils/isCoreLogicFunctionMatchingFilterSettings';
import { TriggerType } from '~/generated-metadata/graphql';

const scoreLead = {
  name: 'score-lead',
  triggerTypes: [TriggerType.CRON],
  serverRouteTriggerSettings: null,
  toolTriggerSettings: { inputSchema: {} },
  workflowActionTriggerSettings: null,
};

const untriggered = {
  ...scoreLead,
  triggerTypes: [],
  toolTriggerSettings: null,
};

const buildNameRule = (value: string): StepFilter => ({
  id: 'name-rule',
  type: 'TEXT',
  stepOutputKey: 'NAME',
  operand: ViewFilterOperand.CONTAINS,
  value,
  stepFilterGroupId: 'group-1',
});

const buildTriggersRule = (
  operand: ViewFilterOperand,
  triggers: string[] = [],
): StepFilter => ({
  id: 'triggers-rule',
  type: 'MULTI_SELECT',
  stepOutputKey: 'TRIGGERS',
  operand,
  value: JSON.stringify(triggers),
  stepFilterGroupId: 'group-1',
});

describe('isCoreLogicFunctionMatchingFilterSettings', () => {
  it.each([
    { rule: buildNameRule('LEAD'), expected: true },
    { rule: buildNameRule('invoice'), expected: false },
    {
      rule: buildTriggersRule(ViewFilterOperand.CONTAINS, ['HTTP', 'AI_TOOL']),
      expected: true,
    },
    {
      rule: buildTriggersRule(ViewFilterOperand.CONTAINS, ['HTTP']),
      expected: false,
    },
    {
      rule: buildTriggersRule(ViewFilterOperand.DOES_NOT_CONTAIN, ['CRON']),
      expected: false,
    },
    { rule: buildTriggersRule(ViewFilterOperand.IS_EMPTY), expected: false },
  ])(
    'matches $rule.stepOutputKey $rule.operand $rule.value: $expected',
    ({ rule, expected }) => {
      expect(
        isCoreLogicFunctionMatchingFilterSettings({
          logicFunction: scoreLead,
          filterSettings: { stepFilters: [rule] },
        }),
      ).toBe(expected);
    },
  );

  it('finds functions without a trigger', () => {
    expect(
      isCoreLogicFunctionMatchingFilterSettings({
        logicFunction: untriggered,
        filterSettings: {
          stepFilters: [buildTriggersRule(ViewFilterOperand.IS_EMPTY)],
        },
      }),
    ).toBe(true);
  });

  it.each([
    { logicalOperator: StepLogicalOperator.AND, expected: false },
    { logicalOperator: StepLogicalOperator.OR, expected: true },
  ])(
    'combines rules with $logicalOperator',
    ({ logicalOperator, expected }) => {
      expect(
        isCoreLogicFunctionMatchingFilterSettings({
          logicFunction: scoreLead,
          filterSettings: {
            stepFilterGroups: [{ id: 'group-1', logicalOperator }],
            stepFilters: [
              buildNameRule('lead'),
              buildTriggersRule(ViewFilterOperand.CONTAINS, ['HTTP']),
            ],
          },
        }),
      ).toBe(expected);
    },
  );
});
