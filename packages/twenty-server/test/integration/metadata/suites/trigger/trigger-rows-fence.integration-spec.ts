import { createHash } from 'crypto';

import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { findWorkflowRunsByCoreWorkflowId } from 'test/integration/graphql/suites/workflow/utils/find-workflow-runs-by-core-workflow-id.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { emitAppEventQueryFactory } from 'test/integration/metadata/suites/event-metadata/utils/emit-app-event-query-factory.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import {
  findTriggerRowsOfApplication,
  findTriggerRowsOfWorkflow,
  type TriggerRow,
} from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import {
  setTriggerRowsReconcileRecorded,
  setTriggerRowsReconcilesRecorded,
  type TriggerRowsReconcile,
} from 'test/integration/metadata/suites/trigger/utils/trigger-rows-reconcile-record.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type EventManifest } from 'twenty-shared/application';
import { WorkflowActionType } from 'twenty-shared/workflow';
import { v4 as uuidv4 } from 'uuid';

import { type AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const LOGIC_FUNCTION_ID = uuidv4();
const AGENT_ID = uuidv4();
const AGENT_TRIGGER_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const OBJECT_NAME_SINGULAR = 'triggerFenceGadget';
const STEP_FILTER_GROUP_ID = uuidv4();
const RECONCILES: TriggerRowsReconcile[] = [
  'LOGIC_FUNCTION_AND_AGENT',
  'WORKFLOW',
];

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: { type: 'object', properties: { text: { type: 'string' } } },
};

describe('triggers of logic functions, agents and workflows, before and after their rows are reconciled (e2e)', () => {
  let markerServer: MarkerServer;
  let executionsUrl: string;
  let objectMetadataId: string;
  let recordId: string;
  let applicationToken: string;
  let coreWorkflowId: string;
  let restoreTriggerRowsReconcileRecords: () => Promise<void>;
  let applicationRows: TriggerRow[];
  let engineRows: TriggerRow[];
  let runAgentTrigger: jest.SpyInstance;

  const countLogicFunctionRuns = () =>
    markerServer.hasMarker(executionsUrl)
      ? markerServer.readMarker(executionsUrl).trim().split('\n').length
      : 0;

  const countAgentRuns = () =>
    runAgentTrigger.mock.calls.filter(
      ([{ triggerId }]) => triggerId === AGENT_TRIGGER_ID,
    ).length;

  const countWorkflowRuns = async () =>
    (await findWorkflowRunsByCoreWorkflowId(coreWorkflowId)).length;

  const invalidateTriggerRowsCache = () =>
    getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatTriggerMaps']);

  const setTriggerRowsActive = async (isActive: boolean) => {
    await globalThis.testDataSource.query(
      `UPDATE core."trigger" SET "isActive" = $2 WHERE id = ANY($1)`,
      [engineRows.map(({ id }) => id), isActive],
    );
    await invalidateTriggerRowsCache();
  };

  // The step filter of the workflow only lets through a name that contains "rows"
  const fireTriggers = async (status: string) => {
    const updateResponse = await makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        gqlFields: 'id',
        recordId,
        data: { name: status },
      }),
    );

    expect(updateResponse.body.errors).toBeUndefined();

    const emitResponse = await makeMetadataApiRequest(
      emitAppEventQueryFactory({
        input: { event: 'messageAdded', properties: { text: status } },
      }),
      applicationToken,
    );

    expect(emitResponse.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();
  };

  beforeAll(async () => {
    markerServer = await startMarkerServer();
    executionsUrl = markerServer.markerUrl('trigger-rows-fence-executions');
    runAgentTrigger = jest
      .spyOn(
        getAppProviderByClassName<AgentTriggerRunnerService>(
          'AgentTriggerRunnerService',
        ),
        'run',
      )
      .mockResolvedValue(undefined);

    const {
      data: { createOneObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: OBJECT_NAME_SINGULAR,
        namePlural: `${OBJECT_NAME_SINGULAR}s`,
        labelSingular: 'Trigger fence gadget',
        labelPlural: 'Trigger fence gadgets',
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    objectMetadataId = createOneObject.id;

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing the trigger rows fence',
      sourcePath: 'test-trigger-rows-fence',
    });
    // The file upload fails while fake timers are on
    jest.useRealTimers();

    const handlerSource = `export const handler = async (payload) => {
  await fetch(${JSON.stringify(executionsUrl)}, { method: 'POST', body: JSON.stringify(payload) + '\\n' });
  return { ok: true };
};`;

    const uploaded = await uploadApplicationFile({
      applicationUniversalIdentifier: TEST_APP_ID,
      fileFolder: 'BuiltLogicFunction',
      filePath: 'dist/on-gadget-updated.mjs',
      filename: 'on-gadget-updated.mjs',
      contentType: 'application/javascript',
      fileBuffer: Buffer.from(handlerSource),
    });

    expect(uploaded.errors).toBeUndefined();

    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          roles: [
            {
              universalIdentifier: TEST_ROLE_ID,
              label: 'Trigger fence role',
              description: 'Reads every record',
              canReadAllObjectRecords: true,
            },
          ],
          events: [MESSAGE_ADDED_EVENT],
          logicFunctions: [
            {
              universalIdentifier: LOGIC_FUNCTION_ID,
              name: 'on-gadget-updated',
              handlerName: 'handler',
              sourceHandlerPath: 'src/on-gadget-updated.ts',
              builtHandlerPath: 'dist/on-gadget-updated.mjs',
              builtHandlerChecksum: createHash('sha256')
                .update(handlerSource)
                .digest('hex'),
              timeoutSeconds: 10,
              databaseEventTriggerSettings: {
                eventName: `${OBJECT_NAME_SINGULAR}.updated`,
              },
            },
          ],
          agents: [
            {
              universalIdentifier: AGENT_ID,
              name: 'reply-assistant',
              label: 'Reply assistant',
              prompt: 'Reply to new messages.',
              triggers: [
                {
                  universalIdentifier: AGENT_TRIGGER_ID,
                  type: 'EVENT',
                  settings: {
                    on: 'appEvent',
                    eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
                  },
                  instructions: 'Reply to this message',
                },
              ],
            },
          ],
        },
      }),
    });

    expect(errors).toBeUndefined();

    const [application] = await globalThis.testDataSource.query(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1`,
      [TEST_APP_ID],
    );

    applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: application.id,
    });

    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        gqlFields: 'id',
        data: { name: 'Gadget' },
      }),
    );

    expect(response.body.errors).toBeUndefined();
    recordId = response.body.data.createTriggerFenceGadget.id;
    await waitForAllJobsToFinish();

    const { coreWorkflowId: createdCoreWorkflowId, coreWorkflowVersionId } =
      await createCoreWorkflow({ name: 'Trigger rows fence' });

    coreWorkflowId = createdCoreWorkflowId;
    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Trigger',
        type: 'DATABASE_EVENT',
        settings: {
          outputSchema: {},
          eventName: `${OBJECT_NAME_SINGULAR}.updated`,
          filter: {
            stepFilterGroups: [
              { id: STEP_FILTER_GROUP_ID, logicalOperator: 'AND' },
            ],
            stepFilters: [
              {
                id: uuidv4(),
                stepFilterGroupId: STEP_FILTER_GROUP_ID,
                type: 'TEXT',
                operand: 'CONTAINS',
                value: 'rows',
                stepOutputKey: '{{trigger.properties.after.name}}',
              },
            ],
          },
        },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });

    const findCompaniesStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: WorkflowActionType.FIND_RECORDS,
    });

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...findCompaniesStep,
        settings: {
          ...findCompaniesStep.settings,
          input: { objectName: 'company', limit: 1 },
        },
      },
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    applicationRows = await findTriggerRowsOfApplication(TEST_APP_ID);
    engineRows = [
      ...applicationRows,
      ...(await findTriggerRowsOfWorkflow(coreWorkflowId)),
    ];
    restoreTriggerRowsReconcileRecords = await setTriggerRowsReconcilesRecorded(
      { reconciles: RECONCILES, isRecorded: false },
    );
  }, 180000);

  afterAll(async () => {
    await waitForAllJobsToFinish();
    await setTriggerRowsActive(true);
    await restoreTriggerRowsReconcileRecords();
    runAgentTrigger.mockRestore();
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: objectMetadataId },
    });
    await markerServer.close();
  }, 120000);

  it('wrote one row per trigger', () => {
    expect(engineRows.map(({ type }) => type).sort()).toEqual([
      'APP_EVENT',
      'DATABASE_EVENT',
      'DATABASE_EVENT',
    ]);
  });

  it('fires from the legacy stores and ignores the rows while the reconcile is not recorded', async () => {
    await setTriggerRowsActive(false);
    await fireTriggers('rows paused');

    expect(countLogicFunctionRuns()).toBe(1);
    expect(countAgentRuns()).toBe(1);
    expect(await countWorkflowRuns()).toBe(1);
  });

  it('fires a trigger that has no row while the reconcile is not recorded', async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."trigger" WHERE id = ANY($1)`,
      [engineRows.map(({ id }) => id)],
    );
    await invalidateTriggerRowsCache();
    await fireTriggers('rows deleted');

    expect(countLogicFunctionRuns()).toBe(2);
    expect(countAgentRuns()).toBe(2);
    expect(await countWorkflowRuns()).toBe(2);
  });

  it('evaluates the step filter of a workflow while the reconcile is not recorded', async () => {
    await fireTriggers('no longer matching');

    expect(countLogicFunctionRuns()).toBe(3);
    expect(await countWorkflowRuns()).toBe(2);
  });

  it('fires from the rows the reconcile wrote once it is recorded', async () => {
    for (const reconcile of RECONCILES) {
      await setTriggerRowsReconcileRecorded({ reconcile, isRecorded: true });
    }

    // The cached parents still carry the ids the engine gave their rows
    for (const { id, universalIdentifier } of engineRows) {
      await globalThis.testDataSource.query(
        `UPDATE core."trigger" SET id = $1 WHERE "universalIdentifier" = $2`,
        [id, universalIdentifier],
      );
    }
    await invalidateTriggerRowsCache();

    expect(
      (await findTriggerRowsOfApplication(TEST_APP_ID)).map(
        ({ universalIdentifier, isActive }) => ({
          universalIdentifier,
          isActive,
        }),
      ),
    ).toEqual(
      applicationRows.map(({ universalIdentifier }) => ({
        universalIdentifier,
        isActive: true,
      })),
    );
    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
      expect.objectContaining({ type: 'DATABASE_EVENT', isActive: true }),
    ]);

    await fireTriggers('rows reconciled');

    expect(countLogicFunctionRuns()).toBe(4);
    expect(countAgentRuns()).toBe(4);
    expect(await countWorkflowRuns()).toBe(3);
  });

  it('no longer fires a trigger whose row is paused once the reconcile is recorded', async () => {
    await setTriggerRowsActive(false);
    await fireTriggers('rows paused again');

    expect(countLogicFunctionRuns()).toBe(4);
    expect(countAgentRuns()).toBe(4);
    expect(await countWorkflowRuns()).toBe(3);
  });
});
