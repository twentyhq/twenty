import {
  getWorkflowTriggerUniversalIdentifier,
  type TriggerSettings,
} from 'twenty-shared/application';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import {
  DELETE_WORKFLOW_TRIGGERS_OFF_ACTIVE_VERSION_QUERY,
  FIND_ACTIVE_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
  FIND_EVENTS_BY_WORKSPACE_AND_UNIVERSAL_IDENTIFIER_QUERY,
  FIND_FIELDS_OF_OBJECTS_QUERY,
  FIND_OBJECTS_BY_WORKSPACE_AND_NAME_QUERY,
  INSERT_WORKFLOW_TRIGGERS_QUERY,
} from 'src/database/commands/upgrade-version-command/2-77/reconcile-workflow-triggers-query.constant';
import { buildLegacyTriggerConditionFields } from 'src/database/commands/upgrade-version-command/2-77/utils/build-legacy-trigger-condition-fields.util';
import {
  deriveLegacyWorkflowTriggerSettings,
  type LegacyWorkflowTriggerFieldRow,
  type LegacyWorkflowTriggerObject,
  type LegacyWorkflowTriggerSettingsDerivation,
  type LegacyWorkflowTriggerType,
} from 'src/database/commands/upgrade-version-command/2-77/utils/derive-legacy-workflow-trigger-settings.util';
import { readLegacyStepFilters } from 'src/database/commands/upgrade-version-command/2-77/utils/read-legacy-step-filters.util';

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

type TriggerCountRow = { workspaceId: string; triggerCount: number };

export type WorkflowTriggerReconciliationResult = {
  deletedTriggerCountByWorkspaceId: Map<string, number>;
  insertedTriggerCountByWorkspaceId: Map<string, number>;
  // Active versions whose automated trigger gets no row and no longer fires, by why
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
  settings: { eventName },
}: Pick<ActiveWorkflowVersionRow, 'settings'>): string | undefined =>
  isNonEmptyString(eventName) ? eventName.split('.')[0] : undefined;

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
  const fieldRowsByObjectMetadataId = new Map<
    string,
    LegacyWorkflowTriggerFieldRow[]
  >();

  if (!isNonEmptyArray(objectMetadataIds)) {
    return fieldRowsByObjectMetadataId;
  }

  const fieldRows: LegacyWorkflowTriggerFieldRow[] = await queryable.query(
    FIND_FIELDS_OF_OBJECTS_QUERY,
    [objectMetadataIds],
  );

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
  // A row without an event name names no object, and its derivation is skipped
  const listenedObjects = page
    .filter(({ type }) => type === 'DATABASE_EVENT')
    .flatMap((row) => {
      const objectNameSingular = readObjectNameSingular(row);

      return isDefined(objectNameSingular)
        ? [
            {
              workspaceId: row.workspaceId,
              objectNameSingular,
              hasFilter: hasFilter(row),
            },
          ]
        : [];
    });

  if (!isNonEmptyArray(listenedObjects)) {
    return new Map();
  }

  const objectRows: ObjectRow[] = await queryable.query(
    FIND_OBJECTS_BY_WORKSPACE_AND_NAME_QUERY,
    [
      listenedObjects.map(({ workspaceId }) => workspaceId),
      listenedObjects.map(({ objectNameSingular }) => objectNameSingular),
    ],
  );
  const fieldRowsOfObjects = await groupFieldRowsByObjectMetadataId({
    queryable,
    objectMetadataIds: objectRows.map(({ id }) => id),
  });
  const filteredObjectKeys = new Set(
    listenedObjects
      .filter((listenedObject) => listenedObject.hasFilter)
      .map(({ workspaceId, objectNameSingular }) =>
        toPairKey({ workspaceId, name: objectNameSingular }),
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

  if (!isNonEmptyArray(appEventRows)) {
    return new Set();
  }

  const eventRows: EventRow[] = await queryable.query(
    FIND_EVENTS_BY_WORKSPACE_AND_UNIVERSAL_IDENTIFIER_QUERY,
    [
      appEventRows.map(({ workspaceId }) => workspaceId),
      appEventRows.map(({ settings }) =>
        String(settings.eventUniversalIdentifier),
      ),
    ],
  );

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

const insertWorkflowTriggerRows = async ({
  queryable,
  rowsToInsert,
}: {
  queryable: Queryable;
  rowsToInsert: WorkflowTriggerRowToInsert[];
}): Promise<TriggerCountRow[]> => {
  if (!isNonEmptyArray(rowsToInsert)) {
    return [];
  }

  return queryable.query(INSERT_WORKFLOW_TRIGGERS_QUERY, [
    JSON.stringify(rowsToInsert),
  ]);
};

// Rows off the active version go first, so that the second step writes their workflows a row
export const reconcileWorkflowTriggers = async (
  queryable: Queryable,
): Promise<WorkflowTriggerReconciliationResult> => {
  const deletedRows: TriggerCountRow[] = await queryable.query(
    DELETE_WORKFLOW_TRIGGERS_OFF_ACTIVE_VERSION_QUERY,
  );
  const deletedTriggerCountByWorkspaceId = new Map(
    deletedRows.map(({ workspaceId, triggerCount }) => [
      workspaceId,
      triggerCount,
    ]),
  );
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

    const insertedRows = await insertWorkflowTriggerRows({
      queryable,
      rowsToInsert,
    });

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
        deletedTriggerCountByWorkspaceId,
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
