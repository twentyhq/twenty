import { isDefined } from 'twenty-shared/utils';

import { buildWorkflowCommandSingleSelectionUpdates } from 'src/database/commands/upgrade-version-command/2-46/utils/build-workflow-command-single-selection-updates.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const NOW = '2026-10-07T12:00:00.000Z';
const SINGLE_SELECTION_CONDITION = 'numberOfSelectedRecords == 1 and ';
const PREVIOUS_EXPRESSION_BY_UNIVERSAL_IDENTIFIER: Record<string, string> = {
  '44f19c85-0fd0-482f-a14e-da513c60b1b3':
    'everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and (everyEquals(selectedRecords, "currentVersion.status", "DRAFT") or includesNone(selectedRecords, "statuses", "ACTIVE")) and noneDefined(selectedRecords, "deletedAt")',
  'f85d552a-87a3-4667-99f7-71b47917539c':
    'everyDefined(selectedRecords, "currentVersion.trigger") and everyDefined(selectedRecords, "currentVersion.steps") and every(selectedRecords, "currentVersion.steps.length") and ((everyEquals(selectedRecords, "currentVersion.trigger.type", "MANUAL") and noneDefined(selectedRecords, "currentVersion.trigger.settings.objectType")) or everyEquals(selectedRecords, "currentVersion.trigger.type", "WEBHOOK") or everyEquals(selectedRecords, "currentVersion.trigger.type", "CRON")) and noneDefined(selectedRecords, "deletedAt")',
  'e57efc2d-00a2-493a-b76c-f2dabd23a5eb':
    'noneDefined(selectedRecords, "deletedAt")',
  '92781d24-b875-4282-8cdb-d127f04a5c7d':
    'noneDefined(selectedRecords, "deletedAt")',
};
const WORKFLOW_COMMAND_UNIVERSAL_IDENTIFIERS = Object.keys(
  PREVIOUS_EXPRESSION_BY_UNIVERSAL_IDENTIFIER,
);

const { allFlatEntityMaps } = computeTwentyStandardApplicationAllFlatEntityMaps(
  {
    now: '2026-10-06T12:00:00.000Z',
    workspaceId: '20202020-1111-4111-8111-111111111111',
    twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
  },
);

const getStandardItem = (universalIdentifier: string): FlatCommandMenuItem => {
  const commandMenuItem =
    allFlatEntityMaps.flatCommandMenuItemMaps.byUniversalIdentifier[
      universalIdentifier
    ];

  if (!isDefined(commandMenuItem)) {
    throw new Error(
      `Standard command menu item ${universalIdentifier} missing`,
    );
  }

  return commandMenuItem;
};

const getPreviousExpression = (universalIdentifier: string) =>
  PREVIOUS_EXPRESSION_BY_UNIVERSAL_IDENTIFIER[universalIdentifier];

const getNextExpression = (universalIdentifier: string) =>
  `${SINGLE_SELECTION_CONDITION}${getPreviousExpression(universalIdentifier)}`;

const withExpressions = (
  getExpression: (universalIdentifier: string) => string | undefined,
) =>
  Object.fromEntries(
    WORKFLOW_COMMAND_UNIVERSAL_IDENTIFIERS.map((universalIdentifier) => [
      universalIdentifier,
      {
        ...getStandardItem(universalIdentifier),
        conditionalAvailabilityExpression:
          getExpression(universalIdentifier) ?? null,
      },
    ]),
  );

const withPreviousExpressions = () => withExpressions(getPreviousExpression);

describe('buildWorkflowCommandSingleSelectionUpdates', () => {
  it('prefixes the workflow commands with the single selection condition', () => {
    const updates = buildWorkflowCommandSingleSelectionUpdates({
      flatCommandMenuItemsByUniversalIdentifier: withPreviousExpressions(),
      now: NOW,
      direction: 'up',
    });

    expect(updates).toHaveLength(WORKFLOW_COMMAND_UNIVERSAL_IDENTIFIERS.length);
    for (const update of updates) {
      expect(update.conditionalAvailabilityExpression).toBe(
        getNextExpression(update.universalIdentifier),
      );
      expect(update.updatedAt).toBe(NOW);
    }
  });

  it('leaves customized expressions untouched', () => {
    const items = withPreviousExpressions();
    const [customizedUniversalIdentifier] =
      WORKFLOW_COMMAND_UNIVERSAL_IDENTIFIERS;
    const customized = items[customizedUniversalIdentifier];

    if (!isDefined(customized)) {
      throw new Error('Expected a workflow command');
    }

    items[customizedUniversalIdentifier] = {
      ...customized,
      conditionalAvailabilityExpression: 'isInSidePanel',
    };

    const updates = buildWorkflowCommandSingleSelectionUpdates({
      flatCommandMenuItemsByUniversalIdentifier: items,
      now: NOW,
      direction: 'up',
    });

    expect(
      updates.map(({ universalIdentifier }) => universalIdentifier),
    ).not.toContain(customizedUniversalIdentifier);
    expect(updates).toHaveLength(
      WORKFLOW_COMMAND_UNIVERSAL_IDENTIFIERS.length - 1,
    );
  });

  it('restores the previous expressions on down', () => {
    const updates = buildWorkflowCommandSingleSelectionUpdates({
      flatCommandMenuItemsByUniversalIdentifier:
        withExpressions(getNextExpression),
      now: NOW,
      direction: 'down',
    });

    expect(updates).toHaveLength(WORKFLOW_COMMAND_UNIVERSAL_IDENTIFIERS.length);
    for (const update of updates) {
      expect(update.conditionalAvailabilityExpression).toBe(
        getPreviousExpression(update.universalIdentifier),
      );
    }
  });
});
