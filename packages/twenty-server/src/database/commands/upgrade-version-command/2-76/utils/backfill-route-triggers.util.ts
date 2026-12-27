import {
  getLogicFunctionTriggerUniversalIdentifier,
  getWorkflowTriggerUniversalIdentifier,
  type TriggerSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import {
  FIND_ACTIVE_WEBHOOK_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
  FIND_LOGIC_FUNCTION_ROUTES_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
  INSERT_ROUTE_TRIGGERS_QUERY,
} from 'src/database/commands/upgrade-version-command/2-76/backfill-route-triggers-query.constant';
import {
  deriveLegacyLogicFunctionRouteTriggerSettings,
  LEGACY_WORKFLOW_WEBHOOK_ROUTE_TRIGGER_SETTINGS,
} from 'src/database/commands/upgrade-version-command/2-76/utils/derive-legacy-route-trigger-settings.util';

const PAGE_SIZE = 500;
const NIL_UUID = '00000000-0000-0000-0000-000000000000';

type LogicFunctionRouteRow = {
  logicFunctionId: string;
  workspaceId: string;
  logicFunctionUniversalIdentifier: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
  settings: Record<string, unknown>;
};

type ActiveWebhookWorkflowVersionRow = {
  workflowVersionId: string;
  workspaceId: string;
  workflowVersionUniversalIdentifier: string;
  isOwnedByWorkflowApplication: boolean;
  hasSettings: boolean;
  workflowId: string;
  workflowUniversalIdentifier: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
};

type RouteTriggerRowToInsert = {
  workspaceId: string;
  universalIdentifier: string;
  applicationId: string;
  type: 'ROUTE';
  settings: TriggerSettings<'ROUTE'>;
  logicFunctionId: string | null;
  workflowId: string | null;
  targetSettings: { workflowVersionUniversalIdentifier: string } | null;
};

type RouteTriggerSkipReason =
  | 'UNMATCHABLE_LOGIC_FUNCTION_ROUTE'
  | 'UNRESOLVED_SETTINGS'
  | 'APPLICATION_MISMATCH';

type RouteTriggerDerivation =
  | { rowToInsert: RouteTriggerRowToInsert }
  | { workspaceId: string; skipReason: RouteTriggerSkipReason };

export type RouteTriggerBackfillResult = {
  insertedTriggerCountByWorkspaceId: Map<string, number>;
  // Logic function routes and active webhook versions that get no row, by why
  skippedRouteCountByReason: Map<string, number>;
  workspaceIdsOfSkippedRoutes: string[];
};

type Queryable = Pick<DataSource, 'query'>;

const deriveLogicFunctionRouteTrigger = ({
  logicFunctionId,
  workspaceId,
  logicFunctionUniversalIdentifier,
  applicationId,
  applicationUniversalIdentifier,
  settings: legacySettings,
}: LogicFunctionRouteRow): RouteTriggerDerivation => {
  const settings = deriveLegacyLogicFunctionRouteTriggerSettings(legacySettings);

  if (!isDefined(settings)) {
    return { workspaceId, skipReason: 'UNMATCHABLE_LOGIC_FUNCTION_ROUTE' };
  }

  return {
    rowToInsert: {
      workspaceId,
      universalIdentifier: getLogicFunctionTriggerUniversalIdentifier({
        applicationUniversalIdentifier,
        logicFunctionUniversalIdentifier,
        triggerType: 'ROUTE',
      }),
      applicationId,
      type: 'ROUTE',
      settings,
      logicFunctionId,
      workflowId: null,
      targetSettings: null,
    },
  };
};

const deriveWorkflowWebhookRouteTrigger = ({
  workspaceId,
  workflowVersionUniversalIdentifier,
  isOwnedByWorkflowApplication,
  hasSettings,
  workflowId,
  workflowUniversalIdentifier,
  applicationId,
  applicationUniversalIdentifier,
}: ActiveWebhookWorkflowVersionRow): RouteTriggerDerivation => {
  if (!hasSettings) {
    return { workspaceId, skipReason: 'UNRESOLVED_SETTINGS' };
  }

  if (!isOwnedByWorkflowApplication) {
    return { workspaceId, skipReason: 'APPLICATION_MISMATCH' };
  }

  return {
    rowToInsert: {
      workspaceId,
      universalIdentifier: getWorkflowTriggerUniversalIdentifier({
        applicationUniversalIdentifier,
        workflowUniversalIdentifier,
        triggerType: 'ROUTE',
      }),
      applicationId,
      type: 'ROUTE',
      settings: LEGACY_WORKFLOW_WEBHOOK_ROUTE_TRIGGER_SETTINGS,
      logicFunctionId: null,
      workflowId,
      targetSettings: { workflowVersionUniversalIdentifier },
    },
  };
};

// Fills the logic functions and the workflows that have no route row; a row already there is never rewritten
export const backfillRouteTriggers = async (
  queryable: Queryable,
): Promise<RouteTriggerBackfillResult> => {
  const insertedTriggerCountByWorkspaceId = new Map<string, number>();
  const skippedRouteCountByReason = new Map<string, number>();
  const workspaceIdsOfSkippedRoutes = new Set<string>();

  const backfillPages = async <TRow>({
    pageQuery,
    readRowId,
    deriveRouteTrigger,
  }: {
    pageQuery: string;
    readRowId: (row: TRow) => string;
    deriveRouteTrigger: (row: TRow) => RouteTriggerDerivation;
  }): Promise<void> => {
    let lastRowId = NIL_UUID;

    while (true) {
      const page: TRow[] = await queryable.query(pageQuery, [
        lastRowId,
        PAGE_SIZE,
      ]);
      const rowsToInsert: RouteTriggerRowToInsert[] = [];

      for (const row of page) {
        const derivation = deriveRouteTrigger(row);

        if ('rowToInsert' in derivation) {
          rowsToInsert.push(derivation.rowToInsert);
          continue;
        }

        skippedRouteCountByReason.set(
          derivation.skipReason,
          (skippedRouteCountByReason.get(derivation.skipReason) ?? 0) + 1,
        );
        workspaceIdsOfSkippedRoutes.add(derivation.workspaceId);
      }

      const insertedRows: { workspaceId: string; triggerCount: number }[] =
        rowsToInsert.length > 0
          ? await queryable.query(INSERT_ROUTE_TRIGGERS_QUERY, [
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

      if (!isDefined(lastRow) || page.length < PAGE_SIZE) {
        return;
      }

      lastRowId = readRowId(lastRow);
    }
  };

  await backfillPages<LogicFunctionRouteRow>({
    pageQuery: FIND_LOGIC_FUNCTION_ROUTES_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
    readRowId: ({ logicFunctionId }) => logicFunctionId,
    deriveRouteTrigger: deriveLogicFunctionRouteTrigger,
  });
  await backfillPages<ActiveWebhookWorkflowVersionRow>({
    pageQuery:
      FIND_ACTIVE_WEBHOOK_WORKFLOW_VERSIONS_WITHOUT_TRIGGER_ROW_PAGE_QUERY,
    readRowId: ({ workflowVersionId }) => workflowVersionId,
    deriveRouteTrigger: deriveWorkflowWebhookRouteTrigger,
  });

  return {
    insertedTriggerCountByWorkspaceId,
    skippedRouteCountByReason,
    workspaceIdsOfSkippedRoutes: [...workspaceIdsOfSkippedRoutes],
  };
};
