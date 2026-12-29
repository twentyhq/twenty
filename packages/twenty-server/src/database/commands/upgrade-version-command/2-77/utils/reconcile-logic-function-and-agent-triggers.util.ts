import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { type StoredExpressionTree } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import {
  FIND_CONDITION_FIELDS_OF_OBJECTS_QUERY,
  FIND_LEGACY_CRON_TRIGGER_SETTINGS_QUERY,
  FIND_LEGACY_ROUTE_TRIGGERS_QUERY,
  FIND_LEGACY_TRIGGER_CONDITION_TREES_PAGE_QUERY,
  FIND_LEGACY_TRIGGERS_WITH_TEXT_CONDITION_QUERY,
  FIND_LEGACY_TRIGGERS_WITHOUT_ROW_QUERY,
  RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY,
} from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-query.constant';
import {
  buildLegacyTriggerConditionFields,
  type LegacyTriggerConditionFieldRow,
} from 'src/database/commands/upgrade-version-command/2-77/utils/build-legacy-trigger-condition-fields.util';
import { compileLegacyTriggerConditionTree } from 'src/database/commands/upgrade-version-command/2-77/utils/compile-legacy-trigger-condition-tree.util';
import { deriveLegacyLogicFunctionRouteTriggerSettings } from 'src/database/commands/upgrade-version-command/2-77/utils/derive-legacy-logic-function-route-trigger-settings.util';
import { isValidLegacyCronTriggerSettings } from 'src/database/commands/upgrade-version-command/2-77/utils/is-valid-legacy-cron-trigger-settings.util';

const CONDITION_TREES_PAGE_SIZE = 500;

type LegacyCronTriggerSettingsRow = {
  cronSettingsKey: string;
  pattern: unknown;
  spreadMs: unknown;
};

type LegacyTriggerConditionTreeRow = {
  triggerKey: string;
  conditionTree: StoredExpressionTree;
};

type LegacyTriggerRow = {
  workspaceId: string;
  applicationId: string;
  logicFunctionId: string | null;
  agentId: string | null;
  identifierValue: string;
  type: string;
  isActive: boolean;
  targetSettings: Record<string, unknown> | null;
  settings: Record<string, unknown>;
};

type LegacyTriggerWithTextConditionRow = LegacyTriggerRow & {
  objectMetadataId: string;
  textCondition: string;
};

type TriggerChange = 'inserted' | 'updated' | 'deleted';

export type LegacyTriggersWithoutRow = {
  reason: string;
  triggerCount: number;
  workspaceCount: number;
  workspaceIds: string[];
};

export type LogicFunctionAndAgentTriggerReconciliationResult = {
  changedTriggerCounts: Record<TriggerChange, number>;
  changedWorkspaceIds: string[];
  legacyTriggersWithoutRow: LegacyTriggersWithoutRow[];
};

type Queryable = Pick<DataSource, 'query'>;

const findInvalidCronSettingsKeys = async (
  queryable: Queryable,
): Promise<string[]> => {
  const cronSettingsRows: LegacyCronTriggerSettingsRow[] =
    await queryable.query(FIND_LEGACY_CRON_TRIGGER_SETTINGS_QUERY);

  return cronSettingsRows
    .filter((cronSettings) => !isValidLegacyCronTriggerSettings(cronSettings))
    .map(({ cronSettingsKey }) => cronSettingsKey);
};

// Read page by page, so the trees of an instance are never all in memory
const findKeysOfTriggersWithUnreadableConditionTree = async (
  queryable: Queryable,
): Promise<string[]> => {
  const unreadableTriggerKeys: string[] = [];
  let lastTriggerKey = '';

  while (true) {
    const page: LegacyTriggerConditionTreeRow[] = await queryable.query(
      FIND_LEGACY_TRIGGER_CONDITION_TREES_PAGE_QUERY,
      [lastTriggerKey, CONDITION_TREES_PAGE_SIZE],
    );

    for (const { triggerKey, conditionTree } of page) {
      if (!isDefined(parseStoredExpressionTree({ tree: conditionTree }))) {
        unreadableTriggerKeys.push(triggerKey);
      }
    }

    const lastRow = page[page.length - 1];

    if (!isDefined(lastRow) || page.length < CONDITION_TREES_PAGE_SIZE) {
      return unreadableTriggerKeys;
    }

    lastTriggerKey = lastRow.triggerKey;
  }
};

const findConditionFieldRowsByObjectMetadataId = async ({
  queryable,
  objectMetadataIds,
}: {
  queryable: Queryable;
  objectMetadataIds: string[];
}): Promise<Map<string, LegacyTriggerConditionFieldRow[]>> => {
  const fieldRows: LegacyTriggerConditionFieldRow[] =
    objectMetadataIds.length > 0
      ? await queryable.query(FIND_CONDITION_FIELDS_OF_OBJECTS_QUERY, [
          objectMetadataIds,
        ])
      : [];
  const fieldRowsByObjectMetadataId = new Map<
    string,
    LegacyTriggerConditionFieldRow[]
  >();

  for (const fieldRow of fieldRows) {
    fieldRowsByObjectMetadataId.set(fieldRow.objectMetadataId, [
      ...(fieldRowsByObjectMetadataId.get(fieldRow.objectMetadataId) ?? []),
      fieldRow,
    ]);
  }

  return fieldRowsByObjectMetadataId;
};

const compileTextConditions = async (
  queryable: Queryable,
): Promise<{
  compiledTriggers: LegacyTriggerRow[];
}> => {
  const legacyTriggers: LegacyTriggerWithTextConditionRow[] =
    await queryable.query(FIND_LEGACY_TRIGGERS_WITH_TEXT_CONDITION_QUERY);

  const objectMetadataIds = [
    ...new Set(legacyTriggers.map(({ objectMetadataId }) => objectMetadataId)),
  ];
  const fieldRowsOfObjects = await findConditionFieldRowsByObjectMetadataId({
    queryable,
    objectMetadataIds,
  });
  const fieldRowsOfRelationTargets =
    await findConditionFieldRowsByObjectMetadataId({
      queryable,
      objectMetadataIds: [
        ...new Set(
          [...fieldRowsOfObjects.values()]
            .flat()
            .map(
              ({ relationTargetObjectMetadataId }) =>
                relationTargetObjectMetadataId,
            )
            .filter(isDefined)
            .filter(
              (relationTargetObjectMetadataId) =>
                !fieldRowsOfObjects.has(relationTargetObjectMetadataId),
            ),
        ),
      ],
    });
  const fieldRowsByObjectMetadataId = new Map([
    ...fieldRowsOfRelationTargets,
    ...fieldRowsOfObjects,
  ]);

  const compiledTriggers = [];

  for (const {
    objectMetadataId,
    textCondition,
    ...legacyTrigger
  } of legacyTriggers) {
    const conditionTree = compileLegacyTriggerConditionTree({
      condition: textCondition,
      fields: buildLegacyTriggerConditionFields({
        objectMetadataId,
        fieldRowsByObjectMetadataId,
      }),
    });

    if (!isDefined(conditionTree)) {
      continue;
    }

    compiledTriggers.push({
      ...legacyTrigger,
      settings: { ...legacyTrigger.settings, conditionTree },
    });
  }

  return { compiledTriggers };
};

const deriveRouteTriggers = async (
  queryable: Queryable,
): Promise<LegacyTriggerRow[]> => {
  const legacyRouteTriggers: LegacyTriggerRow[] = await queryable.query(
    FIND_LEGACY_ROUTE_TRIGGERS_QUERY,
  );

  return legacyRouteTriggers.flatMap((legacyRouteTrigger) => {
    const settings = deriveLegacyLogicFunctionRouteTriggerSettings(
      legacyRouteTrigger.settings,
    );

    return isDefined(settings) ? [{ ...legacyRouteTrigger, settings }] : [];
  });
};

const MAX_REPORTED_WORKSPACE_IDS = 50;

export const reconcileLogicFunctionAndAgentTriggers = async (
  queryable: Queryable,
): Promise<LogicFunctionAndAgentTriggerReconciliationResult> => {
  const invalidCronSettingsKeys = await findInvalidCronSettingsKeys(queryable);
  const unreadableConditionTreeTriggerKeys =
    await findKeysOfTriggersWithUnreadableConditionTree(queryable);
  const { compiledTriggers } = await compileTextConditions(queryable);
  const routeTriggers = await deriveRouteTriggers(queryable);

  const changes: {
    workspaceId: string;
    change: TriggerChange;
    triggerCount: number;
  }[] = await queryable.query(
    RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY,
    [
      invalidCronSettingsKeys,
      unreadableConditionTreeTriggerKeys,
      JSON.stringify([...compiledTriggers, ...routeTriggers]),
    ],
  );
  const changedTriggerCounts = { inserted: 0, updated: 0, deleted: 0 };

  for (const { change, triggerCount } of changes) {
    changedTriggerCounts[change] += triggerCount;
  }

  const legacyTriggersWithoutRow: LegacyTriggersWithoutRow[] =
    await queryable.query(FIND_LEGACY_TRIGGERS_WITHOUT_ROW_QUERY, [
      MAX_REPORTED_WORKSPACE_IDS,
    ]);

  return {
    changedTriggerCounts,
    changedWorkspaceIds: [
      ...new Set(changes.map(({ workspaceId }) => workspaceId)),
    ],
    legacyTriggersWithoutRow,
  };
};
