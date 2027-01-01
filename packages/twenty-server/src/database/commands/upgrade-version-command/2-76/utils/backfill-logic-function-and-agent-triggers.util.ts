import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { type StoredExpressionTree } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import {
  BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY,
  FIND_CONDITION_FIELDS_OF_OBJECTS_QUERY,
  FIND_LEGACY_CRON_TRIGGER_SETTINGS_QUERY,
  FIND_LEGACY_TRIGGER_CONDITION_TREES_PAGE_QUERY,
  FIND_LEGACY_TRIGGERS_WITH_TEXT_CONDITION_QUERY,
} from 'src/database/commands/upgrade-version-command/2-76/backfill-logic-function-and-agent-triggers-query.constant';
import {
  buildLegacyTriggerConditionFields,
  type LegacyTriggerConditionFieldRow,
} from 'src/database/commands/upgrade-version-command/2-76/utils/build-legacy-trigger-condition-fields.util';
import { compileLegacyTriggerConditionTree } from 'src/database/commands/upgrade-version-command/2-76/utils/compile-legacy-trigger-condition-tree.util';
import { isValidLegacyCronTriggerSettings } from 'src/database/commands/upgrade-version-command/2-76/utils/is-valid-legacy-cron-trigger-settings.util';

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

type LegacyTriggerWithTextConditionRow = {
  workspaceId: string;
  applicationId: string;
  logicFunctionId: string | null;
  agentId: string | null;
  identifierValue: string;
  type: string;
  isActive: boolean;
  targetSettings: Record<string, unknown> | null;
  objectMetadataId: string;
  textCondition: string;
  settings: Record<string, unknown>;
};

export type LogicFunctionAndAgentTriggerBackfillResult = {
  insertedTriggerCountByWorkspaceId: Map<string, number>;
  // Workspaces holding a trigger whose text condition does not compile: it gets no row
  workspaceIdsOfUncompiledConditions: string[];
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
  compiledTriggers: Omit<
    LegacyTriggerWithTextConditionRow,
    'objectMetadataId' | 'textCondition'
  >[];
  workspaceIdsOfUncompiledConditions: string[];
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
  const workspaceIdsOfUncompiledConditions = new Set<string>();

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
      workspaceIdsOfUncompiledConditions.add(legacyTrigger.workspaceId);
      continue;
    }

    compiledTriggers.push({
      ...legacyTrigger,
      settings: { ...legacyTrigger.settings, conditionTree },
    });
  }

  return {
    compiledTriggers,
    workspaceIdsOfUncompiledConditions: [...workspaceIdsOfUncompiledConditions],
  };
};

// Identifiers are derived from the target, so a second run inserts nothing
export const backfillLogicFunctionAndAgentTriggers = async (
  queryable: Queryable,
): Promise<LogicFunctionAndAgentTriggerBackfillResult> => {
  const invalidCronSettingsKeys = await findInvalidCronSettingsKeys(queryable);
  const unreadableConditionTreeTriggerKeys =
    await findKeysOfTriggersWithUnreadableConditionTree(queryable);
  const { compiledTriggers, workspaceIdsOfUncompiledConditions } =
    await compileTextConditions(queryable);

  const insertedRows: { workspaceId: string; triggerCount: number }[] =
    await queryable.query(BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY, [
      invalidCronSettingsKeys,
      unreadableConditionTreeTriggerKeys,
      JSON.stringify(compiledTriggers),
    ]);

  return {
    insertedTriggerCountByWorkspaceId: new Map(
      insertedRows.map(({ workspaceId, triggerCount }) => [
        workspaceId,
        triggerCount,
      ]),
    ),
    workspaceIdsOfUncompiledConditions,
  };
};
