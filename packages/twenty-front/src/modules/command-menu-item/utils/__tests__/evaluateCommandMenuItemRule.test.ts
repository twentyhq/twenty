import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type CommandMenuContextApi } from 'twenty-shared/types';

import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { evaluateCommandMenuItemRule } from '@/command-menu-item/utils/evaluateCommandMenuItemRule';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const buildContextApi = ({
  isInSidePanel,
  isCommandMenuItemConditionalAvailabilityEnabled,
}: {
  isInSidePanel: boolean;
  isCommandMenuItemConditionalAvailabilityEnabled: boolean;
}): CommandMenuContextApi => ({
  ...EMPTY_COMMAND_MENU_CONTEXT_API,
  isInSidePanel,
  featureFlags: {
    [FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED]:
      isCommandMenuItemConditionalAvailabilityEnabled,
  },
});

const IN_SIDE_PANEL_RULE: ConditionalEvaluationNode = {
  type: 'VARIABLE',
  path: 'isInSidePanel',
};

describe('evaluateCommandMenuItemRule', () => {
  it('reads the expression while the workspace is on expressions', () => {
    expect(
      evaluateCommandMenuItemRule({
        conditionalRule: IN_SIDE_PANEL_RULE,
        conditionalExpression: 'numberOfSelectedRecords == 0',
        commandMenuContextApi: buildContextApi({
          isInSidePanel: false,
          isCommandMenuItemConditionalAvailabilityEnabled: false,
        }),
      }),
    ).toBe(true);
  });

  it('reads the tree once the workspace is on trees', () => {
    expect(
      evaluateCommandMenuItemRule({
        conditionalRule: IN_SIDE_PANEL_RULE,
        conditionalExpression: 'numberOfSelectedRecords == 0',
        commandMenuContextApi: buildContextApi({
          isInSidePanel: false,
          isCommandMenuItemConditionalAvailabilityEnabled: true,
        }),
      }),
    ).toBe(false);
  });

  it('falls back to an expression the tree parser could not read', () => {
    expect(
      evaluateCommandMenuItemRule({
        conditionalRule: null,
        conditionalExpression: 'numberOfSelectedRecords - 1 == 0',
        commandMenuContextApi: {
          ...buildContextApi({
            isInSidePanel: false,
            isCommandMenuItemConditionalAvailabilityEnabled: true,
          }),
          numberOfSelectedRecords: 3,
        },
      }),
    ).toBe(false);
  });

  it('passes an item without a rule', () => {
    expect(
      evaluateCommandMenuItemRule({
        conditionalRule: null,
        conditionalExpression: null,
        commandMenuContextApi: buildContextApi({
          isInSidePanel: false,
          isCommandMenuItemConditionalAvailabilityEnabled: true,
        }),
      }),
    ).toBe(true);
  });
});
