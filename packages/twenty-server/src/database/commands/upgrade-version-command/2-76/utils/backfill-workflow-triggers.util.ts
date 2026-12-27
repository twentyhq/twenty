import {
  getWorkflowTriggerUniversalIdentifier,
  type TriggerSettings,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import {
  FIND_ACTIVE_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
  FIND_EVENTS_BY_WORKSPACE_AND_UNIVERSAL_IDENTIFIER_QUERY,
  FIND_FIELDS_OF_OBJECTS_QUERY,
  FIND_OBJECTS_BY_WORKSPACE_AND_NAME_QUERY,
  INSERT_WORKFLOW_TRIGGERS_QUERY,
} from 'src/database/commands/upgrade-version-command/2-76/backfill-workflow-triggers-query.constant';
import { buildLegacyTriggerConditionFields } from 'src/database/commands/upgrade-version-command/2-76/utils/build-legacy-trigger-condition-fields.util';
import {
  deriveLegacyWorkflowTriggerSettings,
  type LegacyWorkflowTriggerFieldRow,
  type LegacyWorkflowTriggerObject,
  type LegacyWorkflowTriggerSettingsDerivation,
  type LegacyWorkflowTriggerType,
  readLegacyStepFilters,
} from 'src/database/commands/upgrade-version-command/2-76/utils/derive-legacy-workflow-trigger-settings.util';

const WORKFLOW_VERSIONS_PAGE_SIZE = 500;
const NIL_UUID = '00000000-0000-0000-0000-000000000000';

type ActiveWorkflowVersionRow = {
  workflowVersionId: string;
  workspaceId: string;
  workflowVersionUniversalIdentifier: string;
  isOwnedByWorkflowApplication: boolean;
  workflowId: string;
  workflowUniversalIdentifier: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
  type: LegacyWorkflowTriggerType;
  settings: Record<string, unknown>;
};

type ObjectRow = { id: string; workspaceId: string; nameSingular: string };

type EventRow = { workspaceId: string; universalIdentifier: string };

type WorkflowTriggerRowToInsert = {
  workspaceId: string;
  universalIdentifier: string;
  applicationId: string;
  type: LegacyWorkflowTriggerType;
  settings: TriggerSettings;
  workflowId: string;
  targetSettings: { workflowVersionUniversalIdentifier: string };
};

export type WorkflowTriggerBackfillResult = {
  insertedTriggerCountByWorkspaceId: Map<string, number>;
  skippedWorkflowVersionCountByReason: Map<string, number>;
  workspaceIdsOfSkippedWorkflowVersions: string[];
};

type Queryable = Pick<DataSource, 'query'>;

const toPairKey = ({
  workspaceId,
  name,
}: {
  workspaceId: string;
  name: string;
}) => `${workspaceId}:${name}`;

const readObjectNameSingular = ({
  settings,
}: Pick<ActiveWorkflowVersionRow, 'settings'>) =>
  String(settings.eventName).split('.')[0] ?? '';

const hasFilter = ({
  settings: { filter },
}: Pick<ActiveWorkflowVersionRow, 'settings'>) =>
  isNonEmptyArray(readLegacyStepFilters(filter));

const groupFieldRowsByObjectMetadataId = async ({
  queryable,
  objectMetadataIds,
}: {
  queryable: Queryable;
  objectMetadataIds: string[];
}): Promise<Map<string, LegacyWorkflowTriggerFieldRow[]>> => {
  const fieldRows: LegacyWorkflowTriggerFieldRow[] =
    objectMetadataIds.length > 0
      ? await queryable.query(FIND_FIELDS_OF_OBJECTS_QUERY, [objectMetadataIds])
      : [];
  const fieldRowsByObjectMetadataId = new Map<
    string,
    LegacyWorkflowTriggerFieldRow[]
  >();

  for (const fieldRow of fieldRows) {
    fieldRowsByObjectMetadataId.set(fieldRow.objectMetadataId, [
      ...(fieldRowsByObjectMetadataId.get(fieldRow.objectMetadataId) ?? []),
      fieldRow,
    ]);
  }

  return fieldRowsByObjectMetadataId;
};

const findObjectsOfPage = async ({
  queryable,
  page,
}: {
  queryable: Queryable;
  page: ActiveWorkflowVersionRow[];
}): Promise<Map<string, LegacyWorkflowTriggerObject>> => {
  const recordEventRows = page.filter(({ type }) => type === 'DATABASE_EVENT');
  const objectRows: ObjectRow[] =
    recordEventRows.length > 0
      ? await queryable.query(FIND_OBJECTS_BY_WORKSPACE_AND_NAME_QUERY, [
          recordEventRows.map(({ workspaceId }) => workspaceId),
          recordEventRows.map(readObjectNameSingular),
        ])
      : [];
  const fieldRowsOfObjects = await groupFieldRowsByObjectMetadataId({
    queryable,
    objectMetadataIds: objectRows.map(({ id }) => id),
  });
  const filteredObjectKeys = new Set(
    recordEventRows
      .filter(hasFilter)
      .map((row) =>
        toPairKey({
          workspaceId: row.workspaceId,
          name: readObjectNameSingular(row),
        }),
      ),
  );
  // Only a condition reads the fields of the record a relation points to
  const fieldRowsOfRelationTargets = await groupFieldRowsByObjectMetadataId({
    queryable,
    objectMetadataIds: [
      ...new Set(
        objectRows
          .filter(({ workspaceId, nameSingular }) =>
            filteredObjectKeys.has(
              toPairKey({ workspaceId, name: nameSingular }),
            ),
          )
          .flatMap(({ id }) => fieldRowsOfObjects.get(id) ?? [])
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
  const activeFieldRowsByObjectMetadataId = new Map(
    [...fieldRowsOfRelationTargets, ...fieldRowsOfObjects].map(
      ([objectMetadataId, fieldRows]) => [
        objectMetadataId,
        fieldRows.filter(({ isActive }) => isActive !== false),
      ],
    ),
  );

  return new Map(
    objectRows.map(({ id, workspaceId, nameSingular }) => [
      toPairKey({ workspaceId, name: nameSingular }),
      {
        id,
        fieldRows: fieldRowsOfObjects.get(id) ?? [],
        conditionFields: buildLegacyTriggerConditionFields({
          objectMetadataId: id,
          fieldRowsByObjectMetadataId: activeFieldRowsByObjectMetadataId,
        }),
      },
    ]),
  );
};

const findEventKeysOfPage = async ({
  queryable,
  page,
}: {
  queryable: Queryable;
  page: ActiveWorkflowVersionRow[];
}): Promise<Set<string>> => {
  const appEventRows = page.filter(({ type }) => type === 'APP_EVENT');
  const eventRows: EventRow[] =
    appEventRows.length > 0
      ? await queryable.query(
          FIND_EVENTS_BY_WORKSPACE_AND_UNIVERSAL_IDENTIFIER_QUERY,
          [
            appEventRows.map(({ workspaceId }) => workspaceId),
            appEventRows.map(({ settings }) =>
              String(settings.eventUniversalIdentifier),
            ),
          ],
        )
      : [];

  return new Set(
    eventRows.map(({ workspaceId, universalIdentifier }) =>
      toPairKey({ workspaceId, name: universalIdentifier }),
    ),
  );
};

const deriveTriggerSettingsOfWorkflowVersion = ({
  workflowVersionRow: {
    workspaceId,
    type,
    settings,
    isOwnedByWorkflowApplication,
  },
  objectByKey,
  eventKeys,
}: {
  workflowVersionRow: Pick<
    ActiveWorkflowVersionRow,
    'workspaceId' | 'type' | 'settings' | 'isOwnedByWorkflowApplication'
  >;
  objectByKey: Awaited<ReturnType<typeof findObjectsOfPage>>;
  eventKeys: Awaited<ReturnType<typeof findEventKeysOfPage>>;
}): LegacyWorkflowTriggerSettingsDerivation => {
  if (!isOwnedByWorkflowApplication) {
    return { skipReason: 'APPLICATION_MISMATCH' };
  }

  return deriveLegacyWorkflowTriggerSettings({
    type,
    settings,
    findObject: (objectNameSingular) =>
      objectByKey.get(toPairKey({ workspaceId, name: objectNameSingular })),
    isExistingEvent: (eventUniversalIdentifier) =>
      eventKeys.has(toPairKey({ workspaceId, name: eventUniversalIdentifier })),
  });
};

export const backfillWorkflowTriggers = async (
  queryable: Queryable,
): Promise<WorkflowTriggerBackfillResult> => {
  const insertedTriggerCountByWorkspaceId = new Map<string, number>();
  const skippedWorkflowVersionCountByReason = new Map<string, number>();
  const workspaceIdsOfSkippedWorkflowVersions = new Set<string>();
  let lastWorkflowVersionId = NIL_UUID;

  while (true) {
    const page: ActiveWorkflowVersionRow[] = await queryable.query(
      FIND_ACTIVE_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
      [lastWorkflowVersionId, WORKFLOW_VERSIONS_PAGE_SIZE],
    );
    const objectByKey = await findObjectsOfPage({ queryable, page });
    const eventKeys = await findEventKeysOfPage({ queryable, page });
    const rowsToInsert: WorkflowTriggerRowToInsert[] = [];

    for (const workflowVersionRow of page) {
      const { workspaceId, type } = workflowVersionRow;
      const derivation = deriveTriggerSettingsOfWorkflowVersion({
        workflowVersionRow,
        objectByKey,
        eventKeys,
      });

      if ('skipReason' in derivation) {
        const stepFilterFailureReasons =
          'stepFilterFailureReasons' in derivation
            ? (derivation.stepFilterFailureReasons ?? [])
            : [];

        for (const reason of [
          derivation.skipReason,
          ...new Set(
            stepFilterFailureReasons.map(
              (stepFilterFailureReason) =>
                `${derivation.skipReason}:${stepFilterFailureReason}`,
            ),
          ),
        ]) {
          skippedWorkflowVersionCountByReason.set(
            reason,
            (skippedWorkflowVersionCountByReason.get(reason) ?? 0) + 1,
          );
        }

        workspaceIdsOfSkippedWorkflowVersions.add(workspaceId);
        continue;
      }

      rowsToInsert.push({
        workspaceId,
        universalIdentifier: getWorkflowTriggerUniversalIdentifier({
          applicationUniversalIdentifier:
            workflowVersionRow.applicationUniversalIdentifier,
          workflowUniversalIdentifier:
            workflowVersionRow.workflowUniversalIdentifier,
          triggerType: type,
        }),
        applicationId: workflowVersionRow.applicationId,
        type,
        settings: derivation.settings,
        workflowId: workflowVersionRow.workflowId,
        targetSettings: {
          workflowVersionUniversalIdentifier:
            workflowVersionRow.workflowVersionUniversalIdentifier,
        },
      });
    }

    const insertedRows: { workspaceId: string; triggerCount: number }[] =
      rowsToInsert.length > 0
        ? await queryable.query(INSERT_WORKFLOW_TRIGGERS_QUERY, [
            JSON.stringify(rowsToInsert),
          ])
        : [];

    for (const { workspaceId, triggerCount } of insertedRows) {
      insertedTriggerCountByWorkspaceId.set(
        workspaceId,
        (insertedTriggerCountByWorkspaceId.get(workspaceId) ?? 0) +
          triggerCount,
      );
    }

    const lastRow = page[page.length - 1];

    if (!isDefined(lastRow) || page.length < WORKFLOW_VERSIONS_PAGE_SIZE) {
      return {
        insertedTriggerCountByWorkspaceId,
        skippedWorkflowVersionCountByReason,
        workspaceIdsOfSkippedWorkflowVersions: [
          ...workspaceIdsOfSkippedWorkflowVersions,
        ],
      };
    }

    lastWorkflowVersionId = lastRow.workflowVersionId;
  }
};
