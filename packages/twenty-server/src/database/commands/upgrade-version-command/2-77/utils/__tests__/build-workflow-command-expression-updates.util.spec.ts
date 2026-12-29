import { evaluateConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';

import { WORKFLOW_COMMAND_EXPRESSION_CHANGES } from 'src/database/commands/upgrade-version-command/2-77/constants/workflow-command-expression-changes.constant';
import { buildWorkflowCommandExpressionUpdates } from 'src/database/commands/upgrade-version-command/2-77/utils/build-workflow-command-expression-updates.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const NOW = '2026-12-29T18:00:00.000Z';

const getRule = (conditionalAvailabilityExpression: string | null) =>
  fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression,
    conditionalPinnedExpression: null,
  }).conditionalAvailability;

const buildMaps = (
  expressionByUniversalIdentifier: Record<string, string>,
) => ({
  byUniversalIdentifier: Object.fromEntries(
    Object.entries(expressionByUniversalIdentifier).map(
      ([universalIdentifier, conditionalAvailabilityExpression]) => [
        universalIdentifier,
        {
          universalIdentifier,
          conditionalAvailabilityExpression,
          conditionalAvailability: getRule(conditionalAvailabilityExpression),
        } as FlatCommandMenuItem,
      ],
    ),
  ),
});

describe('buildWorkflowCommandExpressionUpdates', () => {
  it('should bring existing workspaces to the expressions new workspaces get', () => {
    const updates = buildWorkflowCommandExpressionUpdates({
      flatCommandMenuItemMaps: buildMaps(
        Object.fromEntries(
          WORKFLOW_COMMAND_EXPRESSION_CHANGES.map(
            ({ universalIdentifier, from }) => [universalIdentifier, from],
          ),
        ),
      ),
      now: NOW,
    });

    const standardExpressions = Object.fromEntries(
      Object.values(STANDARD_COMMAND_MENU_ITEMS).map((commandMenuItem) => [
        commandMenuItem.universalIdentifier,
        commandMenuItem.conditionalAvailabilityExpression,
      ]),
    );

    expect(updates).toHaveLength(WORKFLOW_COMMAND_EXPRESSION_CHANGES.length);
    for (const update of updates) {
      expect(update.conditionalAvailabilityExpression).toBe(
        standardExpressions[update.universalIdentifier],
      );
      expect(update.conditionalAvailability).not.toBeNull();
      expect(update.conditionalAvailability).toEqual(
        getRule(standardExpressions[update.universalIdentifier]),
      );
    }
  });

  it('should leave customized and already updated commands alone', () => {
    const [customizedCommand, updatedCommand] =
      WORKFLOW_COMMAND_EXPRESSION_CHANGES;

    expect(
      buildWorkflowCommandExpressionUpdates({
        flatCommandMenuItemMaps: buildMaps({
          [customizedCommand.universalIdentifier]: 'isSelectAll',
          [updatedCommand.universalIdentifier]: updatedCommand.to,
        }),
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('should leave a command alone when only its rule tree is customized', () => {
    const [{ universalIdentifier, from }] = WORKFLOW_COMMAND_EXPRESSION_CHANGES;
    const maps = buildMaps({ [universalIdentifier]: from });

    maps.byUniversalIdentifier[universalIdentifier].conditionalAvailability =
      getRule('isSelectAll');

    expect(
      buildWorkflowCommandExpressionUpdates({
        flatCommandMenuItemMaps: maps,
        now: NOW,
      }),
    ).toEqual([]);
  });

  it.each([
    ['WORKFLOWS', true],
    ['WORKFLOW_CREATE_PRIVATE', true],
    ['WORKFLOW_READ', false],
  ])(
    'should offer to create a workflow with %s: %s',
    (permissionFlag, isOffered) => {
      expect(
        evaluateConditionalEvaluationExpression(
          STANDARD_COMMAND_MENU_ITEMS.createCoreWorkflow
            .conditionalAvailabilityExpression,
          {
            pageType: 'INDEX_PAGE',
            permissionFlags: { [permissionFlag]: true },
          },
        ),
      ).toBe(isOffered);
    },
  );
});
