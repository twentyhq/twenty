import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  createDraftFromCoreWorkflowVersion,
  deactivateCoreWorkflowVersion,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import {
  backfillDeletedTriggerRows,
  expectBackfillToRestoreTriggerRows,
} from 'test/integration/metadata/suites/trigger/utils/expect-backfill-to-restore-trigger-rows.util';
import { findTriggerRowsOfWorkflow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import {
  type EventManifest,
  getWorkflowTriggerUniversalIdentifier,
  type TriggerType,
  type WorkflowManifest,
} from 'twenty-shared/application';
import { v4 as uuidv4 } from 'uuid';

import { backfillRouteTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-route-triggers.util';
import { backfillWorkflowTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-workflow-triggers.util';
import { getWorkflowPrefillIds } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-workflows.util';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const APP_WORKFLOW_ID = uuidv4();
const APP_WORKFLOW_STEP_ID = uuidv4();
const STEP_FILTER_GROUP_ID = 'b2c3d4e5-1111-4a2b-8c3d-000000000001';

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: {
    type: 'object',
    properties: { text: { type: 'string', label: 'Text' } },
  },
};

const APP_WORKFLOW: WorkflowManifest = {
  universalIdentifier: APP_WORKFLOW_ID,
  name: 'Declared on a schedule',
  version: {
    trigger: {
      type: 'CRON',
      settings: { type: 'CUSTOM', pattern: '0 7 * * *' },
      nextStepIds: [APP_WORKFLOW_STEP_ID],
    },
    steps: [
      {
        universalIdentifier: APP_WORKFLOW_STEP_ID,
        type: 'EMPTY',
        name: 'Finish',
        input: {},
        nextStepIds: [],
      },
    ],
  },
};

const buildFilter = (stepFilter: Record<string, unknown>) => ({
  stepFilterGroups: [{ id: STEP_FILTER_GROUP_ID, logicalOperator: 'AND' }],
  stepFilters: [
    { id: uuidv4(), stepFilterGroupId: STEP_FILTER_GROUP_ID, ...stepFilter },
  ],
});

const buildTrigger = (type: string, settings: Record<string, unknown>) => ({
  name: 'Trigger',
  type,
  settings: { outputSchema: {}, ...settings },
  nextStepIds: [],
  position: { x: 0, y: 0 },
});

type TriggerCase = {
  type: TriggerType;
  trigger: object;
  expectedSettings: () => Record<string, unknown>;
  nextTrigger: object;
  expectedNextSettings: () => Record<string, unknown>;
  backfill: typeof backfillWorkflowTriggers | typeof backfillRouteTriggers;
};

const WEBHOOK_ROUTE_SETTINGS = {
  httpMethods: ['GET', 'POST'],
  isAuthRequired: false,
};

describe('trigger rows of a workflow', () => {
  let companyObjectMetadataId: string;
  let companyFieldMetadataIdByName: Record<string, string>;
  let coreWorkflowIds: string[] = [];

  const createWorkflowWithTrigger = async (trigger: object) => {
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: 'Trigger rows workflow',
    });

    coreWorkflowIds.push(coreWorkflowId);

    await updateCoreWorkflowVersionTrigger({ coreWorkflowVersionId, trigger });
    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CODE',
    });

    return { coreWorkflowId, coreWorkflowVersionId };
  };

  // A draft keeps the step its trigger starts, which activation requires
  const replaceDraftTrigger = async ({
    coreWorkflowVersionId,
    trigger,
  }: {
    coreWorkflowVersionId: string;
    trigger: object;
  }) => {
    const [{ nextStepIds }] = await globalThis.testDataSource.query(
      `SELECT triggers -> 0 -> 'nextStepIds' AS "nextStepIds" FROM core."workflowVersion" WHERE id = $1`,
      [coreWorkflowVersionId],
    );

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: { ...trigger, nextStepIds },
    });
  };

  const findVersionUniversalIdentifier = async (
    coreWorkflowVersionId: string,
  ): Promise<string> => {
    const [{ universalIdentifier }] = await globalThis.testDataSource.query(
      `SELECT "universalIdentifier" FROM core."workflowVersion" WHERE id = $1`,
      [coreWorkflowVersionId],
    );

    return universalIdentifier;
  };

  const expectBackfillToRestoreRowsOf = (
    coreWorkflowId: string,
    backfill: TriggerCase['backfill'] = backfillWorkflowTriggers,
  ) =>
    expectBackfillToRestoreTriggerRows({
      findTriggerRows: () => findTriggerRowsOfWorkflow(coreWorkflowId),
      backfill,
    });

  const TRIGGER_CASES: TriggerCase[] = [
    {
      type: 'CRON',
      trigger: buildTrigger('CRON', {
        type: 'HOURS',
        schedule: { hour: 2, minute: 15 },
      }),
      expectedSettings: () => ({ pattern: '15 */2 * * *' }),
      nextTrigger: buildTrigger('CRON', {
        type: 'CUSTOM',
        pattern: '0 9 * * 1',
      }),
      expectedNextSettings: () => ({ pattern: '0 9 * * 1' }),
      backfill: backfillWorkflowTriggers,
    },
    {
      type: 'DATABASE_EVENT',
      trigger: buildTrigger('DATABASE_EVENT', {
        eventName: 'company.updated',
        fields: ['employees', 'accountOwnerId'],
        filter: buildFilter({
          type: 'NUMBER',
          operand: 'GREATER_THAN_OR_EQUAL',
          value: '100',
          stepOutputKey: '{{trigger.properties.after.employees}}',
        }),
      }),
      expectedSettings: () => ({
        objectMetadataId: companyObjectMetadataId,
        action: 'updated',
        watchedFieldMetadataIds: [
          companyFieldMetadataIdByName.employees,
          companyFieldMetadataIdByName.accountOwner,
        ],
        conditionTree: expect.objectContaining({ type: expect.any(String) }),
      }),
      nextTrigger: buildTrigger('DATABASE_EVENT', {
        eventName: 'company.upserted',
        fields: ['name'],
      }),
      expectedNextSettings: () => ({
        objectMetadataId: companyObjectMetadataId,
        action: 'upserted',
        watchedFieldMetadataIds: [companyFieldMetadataIdByName.name],
      }),
      backfill: backfillWorkflowTriggers,
    },
    {
      type: 'APP_EVENT',
      trigger: buildTrigger('APP_EVENT', {
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
      }),
      expectedSettings: () => ({
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
      }),
      nextTrigger: buildTrigger('APP_EVENT', {
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
        filter: buildFilter({
          type: 'TEXT',
          operand: 'CONTAINS',
          value: 'hello',
          stepOutputKey: '{{trigger.text}}',
        }),
      }),
      expectedNextSettings: () => ({
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
        conditionTree: expect.objectContaining({ type: expect.any(String) }),
      }),
      backfill: backfillWorkflowTriggers,
    },
    {
      type: 'ROUTE',
      trigger: buildTrigger('WEBHOOK', {
        httpMethod: 'GET',
        authentication: null,
      }),
      expectedSettings: () => WEBHOOK_ROUTE_SETTINGS,
      nextTrigger: buildTrigger('WEBHOOK', {
        httpMethod: 'POST',
        authentication: null,
        expectedBody: { name: 'Acme' },
      }),
      expectedNextSettings: () => WEBHOOK_ROUTE_SETTINGS,
      backfill: backfillRouteTriggers,
    },
  ];

  beforeAll(async () => {
    const companyFields: {
      id: string;
      name: string;
      objectMetadataId: string;
    }[] = await globalThis.testDataSource.query(
      `SELECT "fieldMetadata".id, "fieldMetadata".name, "fieldMetadata"."objectMetadataId"
       FROM core."fieldMetadata" "fieldMetadata"
       JOIN core."objectMetadata" "objectMetadata" ON "objectMetadata".id = "fieldMetadata"."objectMetadataId"
       WHERE "objectMetadata"."nameSingular" = 'company' AND "objectMetadata"."workspaceId" = $1`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    companyObjectMetadataId = companyFields[0].objectMetadataId;
    companyFieldMetadataIdByName = Object.fromEntries(
      companyFields.map(({ id, name }) => [name, id]),
    );

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing workflow trigger rows',
      sourcePath: 'test-workflow-trigger-rows',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: uuidv4(),
        overrides: {
          events: [MESSAGE_ADDED_EVENT],
          workflows: [APP_WORKFLOW],
        },
      }),
      expectToFail: false,
    });
  }, 180000);

  afterEach(async () => {
    if (coreWorkflowIds.length > 0) {
      await deleteCoreWorkflows({ coreWorkflowIds });
    }

    coreWorkflowIds = [];
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  }, 120000);

  describe.each(TRIGGER_CASES)(
    '$type trigger',
    ({
      type,
      trigger,
      expectedSettings,
      nextTrigger,
      expectedNextSettings,
      backfill,
    }) => {
      it('publishes no row before the version is activated', async () => {
        const { coreWorkflowId } = await createWorkflowWithTrigger(trigger);

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
      });

      it('publishes the trigger of the activated version, as the backfill does', async () => {
        const { coreWorkflowId, coreWorkflowVersionId } =
          await createWorkflowWithTrigger(trigger);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId });

        const [
          { workflowUniversalIdentifier, applicationUniversalIdentifier },
        ] = await globalThis.testDataSource.query(
          `SELECT workflow."universalIdentifier" AS "workflowUniversalIdentifier",
               application."universalIdentifier" AS "applicationUniversalIdentifier"
             FROM core."workflow" workflow
             JOIN core."application" application ON application.id = workflow."applicationId"
             WHERE workflow.id = $1`,
          [coreWorkflowId],
        );

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
          expect.objectContaining({
            universalIdentifier: getWorkflowTriggerUniversalIdentifier({
              applicationUniversalIdentifier,
              workflowUniversalIdentifier,
              triggerType: type,
            }),
            type,
            settings: expectedSettings(),
            isActive: true,
            targetSettings: {
              workflowVersionUniversalIdentifier:
                await findVersionUniversalIdentifier(coreWorkflowVersionId),
            },
          }),
        ]);

        await expectBackfillToRestoreRowsOf(coreWorkflowId, backfill);
      });

      it('removes the row when the version is deactivated', async () => {
        const { coreWorkflowId, coreWorkflowVersionId } =
          await createWorkflowWithTrigger(trigger);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId });
        await deactivateCoreWorkflowVersion({ coreWorkflowVersionId });

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
      });

      it('keeps the row on the active version while a draft is edited, then moves it to the draft once activated', async () => {
        const { coreWorkflowId, coreWorkflowVersionId } =
          await createWorkflowWithTrigger(trigger);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId });

        const [activeRow] = await findTriggerRowsOfWorkflow(coreWorkflowId);
        const draft = await createDraftFromCoreWorkflowVersion({
          coreWorkflowId,
          coreWorkflowVersionIdToCopy: coreWorkflowVersionId,
        });

        await replaceDraftTrigger({
          coreWorkflowVersionId: draft.id,
          trigger: nextTrigger,
        });

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
          activeRow,
        ]);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId: draft.id });

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
          expect.objectContaining({
            id: activeRow.id,
            universalIdentifier: activeRow.universalIdentifier,
            type,
            settings: expectedNextSettings(),
            targetSettings: {
              workflowVersionUniversalIdentifier:
                await findVersionUniversalIdentifier(draft.id),
            },
          }),
        ]);

        await expectBackfillToRestoreRowsOf(coreWorkflowId, backfill);
      });

      it('removes the row when the workflow is deleted', async () => {
        const { coreWorkflowId, coreWorkflowVersionId } =
          await createWorkflowWithTrigger(trigger);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId });

        const [{ universalIdentifier }] =
          await findTriggerRowsOfWorkflow(coreWorkflowId);

        await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
        coreWorkflowIds = [];

        expect(
          await globalThis.testDataSource.query(
            `SELECT id FROM core."trigger" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
            [universalIdentifier, SEED_APPLE_WORKSPACE_ID],
          ),
        ).toEqual([]);

        const { flatTriggerMaps } =
          await global.workflowTestServices.workspaceCache.getOrRecompute(
            SEED_APPLE_WORKSPACE_ID,
            ['flatTriggerMaps'],
          );

        expect(
          flatTriggerMaps.byUniversalIdentifier[universalIdentifier],
        ).toBeUndefined();
      });
    },
  );

  it('replaces the row when the next version changes the kind of trigger', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createWorkflowWithTrigger(TRIGGER_CASES[0].trigger);

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    const draft = await createDraftFromCoreWorkflowVersion({
      coreWorkflowId,
      coreWorkflowVersionIdToCopy: coreWorkflowVersionId,
    });

    await replaceDraftTrigger({
      coreWorkflowVersionId: draft.id,
      trigger: buildTrigger('DATABASE_EVENT', { eventName: 'company.created' }),
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId: draft.id });

    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
      expect.objectContaining({
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: companyObjectMetadataId,
          action: 'created',
        },
      }),
    ]);
  });

  it('replaces the row when a scheduled workflow becomes a webhook', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createWorkflowWithTrigger(TRIGGER_CASES[0].trigger);

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    const draft = await createDraftFromCoreWorkflowVersion({
      coreWorkflowId,
      coreWorkflowVersionIdToCopy: coreWorkflowVersionId,
    });

    await replaceDraftTrigger({
      coreWorkflowVersionId: draft.id,
      trigger: buildTrigger('WEBHOOK', {
        httpMethod: 'GET',
        authentication: null,
      }),
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId: draft.id });

    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
      expect.objectContaining({
        type: 'ROUTE',
        settings: WEBHOOK_ROUTE_SETTINGS,
      }),
    ]);
  });

  it('publishes no row for a manual trigger', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createWorkflowWithTrigger(
        buildTrigger('MANUAL', { objectType: 'company' }),
      );

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
  });

  it('activates a workflow whose filter cannot be converted, without a row, and the backfill skips it for the same reason', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createWorkflowWithTrigger(
        buildTrigger('DATABASE_EVENT', {
          eventName: 'company.created',
          filter: buildFilter({
            type: 'TEXT',
            operand: 'CONTAINS',
            value: 'acme',
            stepOutputKey: '{{trigger.properties.after.fieldThatDoesNotExist}}',
          }),
        }),
      );

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    const [{ status }] = await globalThis.testDataSource.query(
      `SELECT status FROM core."workflowVersion" WHERE id = $1`,
      [coreWorkflowVersionId],
    );

    expect(status).toBe('ACTIVE');
    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);

    const {
      skippedWorkflowVersionCountByReason,
      workspaceIdsOfSkippedWorkflowVersions,
    } = await backfillWorkflowTriggers(globalThis.testDataSource);

    expect(
      skippedWorkflowVersionCountByReason.get(
        'UNCONVERTIBLE_FILTER:UNKNOWN_FIELD',
      ),
    ).toBeGreaterThanOrEqual(1);
    expect(workspaceIdsOfSkippedWorkflowVersions).toContain(
      SEED_APPLE_WORKSPACE_ID,
    );
    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
  });

  it('publishes the trigger of a prefilled workflow, as the backfill does', async () => {
    // The test setup deactivates this workflow in the first seeded workspace
    const { coreCreateCompanyWorkflowId, coreQuickLeadWorkflowId } =
      getWorkflowPrefillIds(SEED_YCOMBINATOR_WORKSPACE_ID);

    expect(await findTriggerRowsOfWorkflow(coreQuickLeadWorkflowId)).toEqual(
      [],
    );
    expect(
      await findTriggerRowsOfWorkflow(coreCreateCompanyWorkflowId),
    ).toEqual([
      expect.objectContaining({
        type: 'DATABASE_EVENT',
        settings: expect.objectContaining({ action: 'upserted' }),
      }),
    ]);

    await expectBackfillToRestoreRowsOf(coreCreateCompanyWorkflowId);
  });

  it('publishes the trigger of the version an application declares, as the backfill does', async () => {
    const [{ id: appWorkflowId }] = await globalThis.testDataSource.query(
      `SELECT id FROM core."workflow" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [APP_WORKFLOW_ID, SEED_APPLE_WORKSPACE_ID],
    );

    expect(await findTriggerRowsOfWorkflow(appWorkflowId)).toEqual([
      expect.objectContaining({
        universalIdentifier: getWorkflowTriggerUniversalIdentifier({
          applicationUniversalIdentifier: TEST_APP_ID,
          workflowUniversalIdentifier: APP_WORKFLOW_ID,
          triggerType: 'CRON',
        }),
        type: 'CRON',
        settings: { pattern: '0 7 * * *' },
      }),
    ]);

    const { engineRows, backfilledRows, secondBackfillResult } =
      await backfillDeletedTriggerRows({
        findTriggerRows: () => findTriggerRowsOfWorkflow(appWorkflowId),
        backfill: backfillWorkflowTriggers,
      });

    expect(backfilledRows).toEqual(engineRows);
    expect(secondBackfillResult.insertedTriggerCountByWorkspaceId.size).toBe(0);
  });
});
