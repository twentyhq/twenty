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
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  type EventManifest,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';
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
const AGENT_TRIGGER_ROW_UNIVERSAL_IDENTIFIER =
  getAgentTriggerUniversalIdentifier({
    applicationUniversalIdentifier: TEST_APP_ID,
    agentUniversalIdentifier: AGENT_ID,
    agentTriggerId: AGENT_TRIGGER_ID,
  });
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const OBJECT_NAME_SINGULAR = 'triggerRowsGadget';
const STEP_FILTER_GROUP_ID = uuidv4();

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: { type: 'object', properties: { text: { type: 'string' } } },
};

describe('triggers of logic functions, agents and workflows dispatched from their rows (e2e)', () => {
  let markerServer: MarkerServer;
  let executionsUrl: string;
  let objectMetadataId: string;
  let recordId: string;
  let applicationToken: string;
  let coreWorkflowId: string;
  let triggerRows: TriggerRow[];
  let runAgentTrigger: jest.SpyInstance;

  const countLogicFunctionRuns = () =>
    markerServer.hasMarker(executionsUrl)
      ? markerServer.readMarker(executionsUrl).trim().split('\n').length
      : 0;

  const countAgentRuns = () =>
    runAgentTrigger.mock.calls.filter(
      ([{ triggerId }]) => triggerId === AGENT_TRIGGER_ROW_UNIVERSAL_IDENTIFIER,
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
      [triggerRows.map(({ id }) => id), isActive],
    );
    await invalidateTriggerRowsCache();
  };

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
    executionsUrl = markerServer.markerUrl('trigger-rows-executions');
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
        labelSingular: 'Trigger rows gadget',
        labelPlural: 'Trigger rows gadgets',
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    objectMetadataId = createOneObject.id;

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing the dispatch from trigger rows',
      sourcePath: 'test-trigger-rows-dispatch',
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
              label: 'Trigger rows role',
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
    recordId = response.body.data.createTriggerRowsGadget.id;
    await waitForAllJobsToFinish();

    const { coreWorkflowId: createdCoreWorkflowId, coreWorkflowVersionId } =
      await createCoreWorkflow({ name: 'Trigger rows dispatch' });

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

    triggerRows = [
      ...(await findTriggerRowsOfApplication(TEST_APP_ID)),
      ...(await findTriggerRowsOfWorkflow(coreWorkflowId)),
    ];
  }, 180000);

  afterAll(async () => {
    await waitForAllJobsToFinish();
    await setTriggerRowsActive(true);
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
    expect(triggerRows.map(({ type }) => type).sort()).toEqual([
      'APP_EVENT',
      'DATABASE_EVENT',
      'DATABASE_EVENT',
    ]);
  });

  it('fires every trigger the event and its condition match', async () => {
    await fireTriggers('matching rows');

    expect(countLogicFunctionRuns()).toBe(1);
    expect(countAgentRuns()).toBe(1);
    expect(await countWorkflowRuns()).toBe(1);

    await fireTriggers('no longer matching');

    expect(countLogicFunctionRuns()).toBe(2);
    expect(countAgentRuns()).toBe(2);
    expect(await countWorkflowRuns()).toBe(1);
  });

  it('fires nothing while the rows are paused', async () => {
    await setTriggerRowsActive(false);
    await fireTriggers('paused rows');

    expect(countLogicFunctionRuns()).toBe(2);
    expect(countAgentRuns()).toBe(2);
    expect(await countWorkflowRuns()).toBe(1);
  });
});
