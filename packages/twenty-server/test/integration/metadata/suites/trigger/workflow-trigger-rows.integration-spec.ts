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
import { backfillDeletedTriggerRows } from 'test/integration/metadata/suites/trigger/utils/backfill-deleted-trigger-rows.util';
import { expectBackfillToRestoreTriggerRows } from 'test/integration/metadata/suites/trigger/utils/expect-backfill-to-restore-trigger-rows.util';
import { findTriggerRowsOfWorkflow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import { restoreLegacyTriggerColumnsForSuite } from 'test/integration/metadata/suites/trigger/utils/restore-legacy-trigger-columns-for-suite.util';
import {
  type EventManifest,
  getWorkflowTriggerUniversalIdentifier,
  type TriggerType,
  type WorkflowManifest,
} from 'twenty-shared/application';
import { type ObjectRecordCreateEvent } from 'twenty-shared/database-events';
import {
  type StepFilter,
  StepLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { backfillRouteTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-route-triggers.util';
import { backfillWorkflowTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-workflow-triggers.util';
import { reconcileWorkflowTriggers } from 'src/database/commands/upgrade-version-command/2-77/utils/reconcile-workflow-triggers.util';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';
import { filterEventsMatchingDatabaseEventTrigger } from 'src/engine/workspace-event-emitter/utils/filter-events-matching-database-event-trigger.util';
import { evaluateStepFilters } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/evaluate-step-filters.util';
import { getWorkflowPrefillIds } from 'src/engine/workspace-manager/standard-objects-prefill-data/utils/prefill-workflows.util';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const APP_WORKFLOW_ID = uuidv4();
const APP_WORKFLOW_STEP_ID = uuidv4();
const APP_ROLE_ID = uuidv4();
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

type StoredStepFilter = Pick<StepFilter, 'type' | 'stepOutputKey' | 'value'> & {
  operand: `${ViewFilterOperand}`;
};

const buildFilterOf = (stepFilters: StoredStepFilter[]) => ({
  stepFilterGroups: [
    { id: STEP_FILTER_GROUP_ID, logicalOperator: StepLogicalOperator.AND },
  ],
  stepFilters: stepFilters.map((stepFilter) => ({
    id: uuidv4(),
    stepFilterGroupId: STEP_FILTER_GROUP_ID,
    ...stepFilter,
    operand: ViewFilterOperand[stepFilter.operand],
  })),
});

const buildFilter = (stepFilter: StoredStepFilter) =>
  buildFilterOf([stepFilter]);

// What "Add filter" stores before a field is selected
const EMPTY_STEP_FILTER: StoredStepFilter = {
  type: 'unknown',
  stepOutputKey: '',
  operand: 'IS',
  value: '',
};

const MISSING_FIELD_IS_EMPTY_STEP_FILTER: StoredStepFilter = {
  type: 'TEXT',
  stepOutputKey: '{{trigger.properties.after.fieldThatDoesNotExist}}',
  operand: 'IS_EMPTY',
  value: '',
};

const MISSING_FIELD_CONTAINS_ACME_STEP_FILTER: StoredStepFilter = {
  ...MISSING_FIELD_IS_EMPTY_STEP_FILTER,
  operand: 'CONTAINS',
  value: 'acme',
};

const NAME_CONTAINS_ACME_STEP_FILTER: StoredStepFilter = {
  type: 'TEXT',
  stepOutputKey: '{{trigger.properties.after.name}}',
  operand: 'CONTAINS',
  value: 'Acme',
};

const COMPANY_CREATED_EVENTS: ObjectRecordCreateEvent<{
  id: string;
  name: string;
}>[] = ['Acme', 'Globex'].map((name, index) => ({
  eventId: `event-${index}`,
  recordId: `company-${index}`,
  properties: { after: { id: `company-${index}`, name } },
}));

const buildTrigger = ({
  type,
  settings,
}: {
  type: string;
  settings: Record<string, unknown>;
}) => ({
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
  restoreLegacyTriggerColumnsForSuite();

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

  // Stores the filter on a version activated without it, as a version activated before trigger rows holds it
  const backfillActiveVersionStoredWithFilter = async <
    TBackfillResult extends {
      insertedTriggerCountByWorkspaceId: Map<string, number>;
    },
  >({
    filter,
    backfill,
  }: {
    filter: ReturnType<typeof buildFilterOf>;
    backfill: (
      queryable: typeof globalThis.testDataSource,
    ) => Promise<TBackfillResult>;
  }) => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createWorkflowWithTrigger(
        buildTrigger({
          type: 'DATABASE_EVENT',
          settings: { eventName: 'company.created' },
        }),
      );

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    return backfillDeletedTriggerRows({
      findTriggerRows: () => findTriggerRowsOfWorkflow(coreWorkflowId),
      backfill,
      seedLegacyStores: async () => {
        await globalThis.testDataSource.query(
          `UPDATE core."workflowVersion" SET triggers = jsonb_set(triggers, '{0,settings,filter}', $1::jsonb) WHERE id = $2`,
          [JSON.stringify(filter), coreWorkflowVersionId],
        );

        return async () => {
          await globalThis.testDataSource.query(
            `UPDATE core."workflowVersion" SET triggers = triggers #- '{0,settings,filter}' WHERE id = $1`,
            [coreWorkflowVersionId],
          );
        };
      },
    });
  };

  const expectBackfillToRestoreRowsOf = ({
    coreWorkflowId,
    backfill = backfillWorkflowTriggers,
  }: {
    coreWorkflowId: string;
    backfill?: TriggerCase['backfill'] | typeof reconcileWorkflowTriggers;
  }) =>
    expectBackfillToRestoreTriggerRows({
      findTriggerRows: () => findTriggerRowsOfWorkflow(coreWorkflowId),
      backfill,
    });

  const TRIGGER_CASES: TriggerCase[] = [
    {
      type: 'CRON',
      trigger: buildTrigger({
        type: 'CRON',
        settings: {
          type: 'HOURS',
          schedule: { hour: 2, minute: 15 },
        },
      }),
      expectedSettings: () => ({ pattern: '15 */2 * * *' }),
      nextTrigger: buildTrigger({
        type: 'CRON',
        settings: {
          type: 'CUSTOM',
          pattern: '0 9 * * 1',
        },
      }),
      expectedNextSettings: () => ({ pattern: '0 9 * * 1' }),
      backfill: backfillWorkflowTriggers,
    },
    {
      type: 'DATABASE_EVENT',
      trigger: buildTrigger({
        type: 'DATABASE_EVENT',
        settings: {
          eventName: 'company.updated',
          fields: ['employees', 'accountOwner', 'accountOwnerId'],
          filter: buildFilter({
            type: 'NUMBER',
            operand: 'GREATER_THAN_OR_EQUAL',
            value: '100',
            stepOutputKey: '{{trigger.properties.after.employees}}',
          }),
        },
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
      nextTrigger: buildTrigger({
        type: 'DATABASE_EVENT',
        settings: {
          eventName: 'company.upserted',
          fields: ['name'],
        },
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
      trigger: buildTrigger({
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
        },
      }),
      expectedSettings: () => ({
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
      }),
      nextTrigger: buildTrigger({
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
          filter: buildFilter({
            type: 'TEXT',
            operand: 'CONTAINS',
            value: 'hello',
            stepOutputKey: '{{trigger.text}}',
          }),
        },
      }),
      expectedNextSettings: () => ({
        eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
        conditionTree: expect.objectContaining({ type: expect.any(String) }),
      }),
      backfill: backfillWorkflowTriggers,
    },
    {
      type: 'ROUTE',
      trigger: buildTrigger({
        type: 'WEBHOOK',
        settings: {
          httpMethod: 'GET',
          authentication: null,
        },
      }),
      expectedSettings: () => WEBHOOK_ROUTE_SETTINGS,
      nextTrigger: buildTrigger({
        type: 'WEBHOOK',
        settings: {
          httpMethod: 'POST',
          authentication: null,
          expectedBody: { name: 'Acme' },
        },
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
        roleId: APP_ROLE_ID,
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
            targetSettings: null,
          }),
        ]);

        await expectBackfillToRestoreRowsOf({ coreWorkflowId, backfill });
      });

      it('keeps the row through the 2.77 reconciliation, which writes it again when it is missing', async () => {
        const { coreWorkflowId, coreWorkflowVersionId } =
          await createWorkflowWithTrigger(trigger);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId });

        const rowsBefore = await findTriggerRowsOfWorkflow(coreWorkflowId);

        expect(rowsBefore).toHaveLength(1);

        await reconcileWorkflowTriggers(globalThis.testDataSource);

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual(
          rowsBefore,
        );

        await expectBackfillToRestoreRowsOf({
          coreWorkflowId,
          backfill: reconcileWorkflowTriggers,
        });
      });

      it('removes the row when the version is deactivated', async () => {
        const { coreWorkflowId, coreWorkflowVersionId } =
          await createWorkflowWithTrigger(trigger);

        await activateCoreWorkflowVersion({ coreWorkflowVersionId });
        await deactivateCoreWorkflowVersion({ coreWorkflowVersionId });

        expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
      });

      it('keeps the row of the active version while a draft is edited, then updates it once the draft is activated', async () => {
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
            targetSettings: null,
          }),
        ]);

        await expectBackfillToRestoreRowsOf({ coreWorkflowId, backfill });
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
      trigger: buildTrigger({
        type: 'DATABASE_EVENT',
        settings: { eventName: 'company.created' },
      }),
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
      trigger: buildTrigger({
        type: 'WEBHOOK',
        settings: {
          httpMethod: 'GET',
          authentication: null,
        },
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
        buildTrigger({ type: 'MANUAL', settings: { objectType: 'company' } }),
      );

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
  });

  describe.each([
    {
      case: 'a condition without a field',
      stepFilter: EMPTY_STEP_FILTER,
      userFriendlyMessage:
        'A condition of the trigger filter has no field. Select a field or remove the condition.',
    },
    {
      case: 'a condition on a field the object does not have',
      stepFilter: MISSING_FIELD_IS_EMPTY_STEP_FILTER,
      userFriendlyMessage:
        'The trigger filter uses the field \\"fieldThatDoesNotExist\\", which does not exist or is deactivated. Select another field or remove the condition.',
    },
  ])('a trigger filter with $case', ({ stepFilter, userFriendlyMessage }) => {
    it('is refused at activation and leaves the version a draft without a row', async () => {
      const { coreWorkflowId, coreWorkflowVersionId } =
        await createWorkflowWithTrigger(
          buildTrigger({
            type: 'DATABASE_EVENT',
            settings: {
              eventName: 'company.created',
              filter: buildFilter(stepFilter),
            },
          }),
        );

      await expect(
        activateCoreWorkflowVersion({ coreWorkflowVersionId }),
      ).rejects.toThrow(userFriendlyMessage);

      const [{ status }] = await globalThis.testDataSource.query(
        `SELECT status FROM core."workflowVersion" WHERE id = $1`,
        [coreWorkflowVersionId],
      );

      expect(status).toBe('DRAFT');
      expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);
    });
  });

  it.each([
    {
      case: 'a condition without a field fires on every record',
      stepFilters: [EMPTY_STEP_FILTER],
      expectedFiring: [true, true],
    },
    {
      case: 'a condition without a field next to another one leaves the other to decide',
      stepFilters: [EMPTY_STEP_FILTER, NAME_CONTAINS_ACME_STEP_FILTER],
      expectedFiring: [true, false],
    },
    {
      case: 'an emptiness check on a field the object does not have fires on every record',
      stepFilters: [MISSING_FIELD_IS_EMPTY_STEP_FILTER],
      expectedFiring: [true, true],
    },
    {
      case: 'a text search on a field the object does not have fires on none',
      stepFilters: [MISSING_FIELD_CONTAINS_ACME_STEP_FILTER],
      expectedFiring: [false, false],
    },
  ])(
    'backfills a version that was already active as its filter was read: $case',
    async ({ stepFilters, expectedFiring }) => {
      const filter = buildFilterOf(stepFilters);
      const { backfilledRows } = await backfillActiveVersionStoredWithFilter({
        filter,
        backfill: backfillWorkflowTriggers,
      });

      expect(backfilledRows).toHaveLength(1);

      const storedConditionTree = backfilledRows[0].settings.conditionTree;

      expect(isPlainObject(storedConditionTree)).toBe(true);

      const conditionTree = isPlainObject(storedConditionTree)
        ? storedConditionTree
        : undefined;
      const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
        await global.workflowTestServices.workspaceCache.getOrRecompute(
          SEED_APPLE_WORKSPACE_ID,
          ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        );
      const { events: firingEvents } =
        await filterEventsMatchingDatabaseEventTrigger({
          events: COMPANY_CREATED_EVENTS,
          eventName: 'company.created',
          conditionTree,
          fields: buildValidationRuleFieldDescriptors({
            objectMetadataId: companyObjectMetadataId,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          }),
        });

      expect(
        COMPANY_CREATED_EVENTS.map((event) =>
          evaluateStepFilters({ ...filter, context: { trigger: event } }),
        ),
      ).toEqual(expectedFiring);
      expect(
        COMPANY_CREATED_EVENTS.map((event) => firingEvents.includes(event)),
      ).toEqual(expectedFiring);
    },
  );

  it('reconciles a version that was already active into the row the backfill gives it', async () => {
    const filter = buildFilterOf([
      EMPTY_STEP_FILTER,
      NAME_CONTAINS_ACME_STEP_FILTER,
    ]);
    const { backfilledRows } = await backfillActiveVersionStoredWithFilter({
      filter,
      backfill: backfillWorkflowTriggers,
    });
    const { backfilledRows: reconciledRows } =
      await backfillActiveVersionStoredWithFilter({
        filter,
        backfill: reconcileWorkflowTriggers,
      });

    expect(reconciledRows).toHaveLength(1);
    expect(reconciledRows[0].settings).toEqual(backfilledRows[0].settings);
  });

  it('counts the already active version whose filter still cannot be converted, and gives it no row', async () => {
    const { backfilledRows, backfillResult } =
      await backfillActiveVersionStoredWithFilter({
        backfill: backfillWorkflowTriggers,
        filter: buildFilter({
          type: 'DATE',
          operand: 'IS',
          value: '',
          stepOutputKey: 'tomorrow',
        }),
      });

    expect(backfilledRows).toEqual([]);
    expect(
      backfillResult.skippedWorkflowVersionCountByReason.get(
        'UNCONVERTIBLE_FILTER:UNSUPPORTED_LEFT_VALUE',
      ),
    ).toBeGreaterThanOrEqual(1);
    expect(backfillResult.workspaceIdsOfSkippedWorkflowVersions).toContain(
      SEED_APPLE_WORKSPACE_ID,
    );
  });

  it('refuses to sync an application whose workflow has a trigger that cannot be published', async () => {
    const [{ id: appWorkflowId }] = await globalThis.testDataSource.query(
      `SELECT id FROM core."workflow" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [APP_WORKFLOW_ID, SEED_APPLE_WORKSPACE_ID],
    );
    const rowsBefore = await findTriggerRowsOfWorkflow(appWorkflowId);
    const [{ universalIdentifier: companyUniversalIdentifier }] =
      await globalThis.testDataSource.query(
        `SELECT "universalIdentifier" FROM core."objectMetadata" WHERE id = $1`,
        [companyObjectMetadataId],
      );

    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: APP_ROLE_ID,
        overrides: {
          events: [MESSAGE_ADDED_EVENT],
          workflows: [
            {
              ...APP_WORKFLOW,
              version: {
                ...APP_WORKFLOW.version,
                trigger: {
                  type: 'DATABASE_EVENT',
                  settings: {
                    objectUniversalIdentifier: companyUniversalIdentifier,
                    action: 'created',
                    filter: buildFilter(EMPTY_STEP_FILTER),
                  },
                  nextStepIds: [APP_WORKFLOW_STEP_ID],
                },
              },
            },
          ],
        },
      }),
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.userFriendlyMessage).toBe(
      'A condition of the trigger filter has no field. Select a field or remove the condition.',
    );
    expect(await findTriggerRowsOfWorkflow(appWorkflowId)).toEqual(rowsBefore);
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

    await expectBackfillToRestoreRowsOf({
      coreWorkflowId: coreCreateCompanyWorkflowId,
    });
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
