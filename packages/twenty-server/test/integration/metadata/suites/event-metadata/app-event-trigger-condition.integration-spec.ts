import { createHash } from 'crypto';

import { isObject } from '@sniptt/guards';

import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { findWorkflowRunsByCoreWorkflowId } from 'test/integration/graphql/suites/workflow/utils/find-workflow-runs-by-core-workflow-id.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { findConnectionProvidersByApplication } from 'test/integration/metadata/suites/connection-provider/utils/find-connection-providers-by-application.util';
import { emitAppEventQueryFactory } from 'test/integration/metadata/suites/event-metadata/utils/emit-app-event-query-factory.util';
import { findTriggerRowsOfWorkflow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import { setTriggerRowsReconcilesRecorded } from 'test/integration/metadata/suites/trigger/utils/trigger-rows-reconcile-record.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  type EventManifest,
  type EventOccurrence,
  getLogicFunctionTriggerUniversalIdentifier,
} from 'twenty-shared/application';
import {
  ConnectedAccountProvider,
  type StoredExpressionTree,
} from 'twenty-shared/types';
import { TRIGGER_STEP_ID, WorkflowActionType } from 'twenty-shared/workflow';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const ON_MESSAGE_ADDED_FUNCTION_ID = uuidv4();
const LISTENED_CONNECTED_ACCOUNT_ID = uuidv4();
const OTHER_CONNECTED_ACCOUNT_ID = uuidv4();
const STEP_FILTER_GROUP_ID = uuidv4();

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: {
    type: 'object',
    properties: {
      accountId: { type: 'string', format: 'connection', label: 'Account' },
      text: { type: 'string', label: 'Text' },
    },
    required: ['accountId'],
  },
};

const URGENT_TEXT_CONDITION: StoredExpressionTree = {
  type: 'FUNCTION_CALL',
  functionName: 'includes',
  arguments: [
    { type: 'VARIABLE', path: 'event.properties.text' },
    { type: 'LITERAL', value: 'urgent' },
  ],
};

describe('app event triggers scoped to a connection and a condition (e2e)', () => {
  let restoreTriggerRowsReconcileRecords: () => Promise<void>;
  let markerServer: MarkerServer;
  let executionsUrl: string;
  let applicationToken: string;
  let coreWorkflowId: string;

  const emitMessageAdded = async ({
    accountId,
    text,
  }: {
    accountId: string;
    text: string;
  }): Promise<string> => {
    const response = await makeMetadataApiRequest(
      emitAppEventQueryFactory({
        input: { event: 'messageAdded', properties: { accountId, text } },
      }),
      applicationToken,
    );

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();

    return response.body.data.emitAppEvent.id;
  };

  const readLogicFunctionExecutions = (): EventOccurrence[] =>
    markerServer.hasMarker(executionsUrl)
      ? markerServer
          .readMarker(executionsUrl)
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line))
      : [];

  const findWorkflowRunOccurrenceIds = async () =>
    (await findWorkflowRunsByCoreWorkflowId(coreWorkflowId)).map(
      ({ state }) => {
        const occurrence = state.stepInfos[TRIGGER_STEP_ID]?.result;

        return isObject(occurrence) && 'id' in occurrence
          ? occurrence.id
          : undefined;
      },
    );

  beforeAll(async () => {
    restoreTriggerRowsReconcileRecords = await setTriggerRowsReconcilesRecorded(
      {
        reconciles: ['LOGIC_FUNCTION_AND_AGENT', 'WORKFLOW'],
        isRecorded: true,
      },
    );
    markerServer = await startMarkerServer();
    executionsUrl = markerServer.markerUrl('app-event-condition-executions');

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing app event trigger conditions',
      sourcePath: 'test-app-event-trigger-conditions',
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
      filePath: 'dist/on-message-added.mjs',
      filename: 'on-message-added.mjs',
      contentType: 'application/javascript',
      fileBuffer: Buffer.from(handlerSource),
    });

    expect(uploaded.errors).toBeUndefined();

    await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          events: [MESSAGE_ADDED_EVENT],
          connectionProviders: [
            {
              universalIdentifier: uuidv4(),
              name: 'chat',
              displayName: 'Chat',
              type: 'oauth',
              oauth: {
                authorizationEndpoint: 'https://chat.example.com/authorize',
                tokenEndpoint: 'https://chat.example.com/token',
                scopes: ['read'],
                clientIdVariable: 'CHAT_CLIENT_ID',
                clientSecretVariable: 'CHAT_CLIENT_SECRET',
              },
            },
          ],
          logicFunctions: [
            {
              universalIdentifier: ON_MESSAGE_ADDED_FUNCTION_ID,
              name: 'on-message-added',
              handlerName: 'handler',
              sourceHandlerPath: 'src/on-message-added.ts',
              builtHandlerPath: 'dist/on-message-added.mjs',
              builtHandlerChecksum: createHash('sha256')
                .update(handlerSource)
                .digest('hex'),
              timeoutSeconds: 10,
              eventTriggerSettings: {
                on: 'appEvent',
                eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
              },
            },
          ],
        },
      }),
      expectToFail: false,
    });

    const [provider] = await findConnectionProvidersByApplication(TEST_APP_ID);
    const [userWorkspace] = await globalThis.testDataSource.query(
      `SELECT id FROM core."userWorkspace" WHERE "workspaceId" = $1 LIMIT 1`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    for (const [connectedAccountId, handle] of [
      [LISTENED_CONNECTED_ACCOUNT_ID, 'listened@apple.dev'],
      [OTHER_CONNECTED_ACCOUNT_ID, 'other@apple.dev'],
    ]) {
      await globalThis.testDataSource.query(
        `INSERT INTO core."connectedAccount"
           (id, handle, provider, scope, "workspaceId", "userWorkspaceId", "applicationId", "connectionProviderId", "accessToken")
         VALUES ($1, $2, $3, 'WORKSPACE', $4, $5, $6, $7, 'enc:v2:token')`,
        [
          connectedAccountId,
          handle,
          ConnectedAccountProvider.APP,
          SEED_APPLE_WORKSPACE_ID,
          userWorkspace.id,
          provider.applicationId,
          provider.id,
        ],
      );
    }

    applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: provider.applicationId,
    });

    const createdCoreWorkflow = await createCoreWorkflow({
      name: 'Runs on the urgent messages of one account',
    });

    coreWorkflowId = createdCoreWorkflow.coreWorkflowId;

    const { coreWorkflowVersionId } = createdCoreWorkflow;

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Message added',
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
          connectedAccountId: LISTENED_CONNECTED_ACCOUNT_ID,
          outputSchema: {},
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
                value: 'urgent',
                stepOutputKey: '{{trigger.properties.text}}',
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
  }, 180000);

  afterAll(async () => {
    await waitForAllJobsToFinish();
    await restoreTriggerRowsReconcileRecords();
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    await globalThis.testDataSource.query(
      `DELETE FROM core."connectedAccount" WHERE id = ANY($1)`,
      [[LISTENED_CONNECTED_ACCOUNT_ID, OTHER_CONNECTED_ACCOUNT_ID]],
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
    await markerServer.close();
  }, 120000);

  it('runs a workflow of another application only for the matching occurrences of the account it names', async () => {
    expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
      expect.objectContaining({
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID,
          connectedAccountId: LISTENED_CONNECTED_ACCOUNT_ID,
          conditionTree: URGENT_TEXT_CONDITION,
        },
      }),
    ]);

    await emitMessageAdded({
      accountId: LISTENED_CONNECTED_ACCOUNT_ID,
      text: 'nothing special',
    });
    await emitMessageAdded({
      accountId: OTHER_CONNECTED_ACCOUNT_ID,
      text: 'urgent on another account',
    });

    expect(await findWorkflowRunOccurrenceIds()).toEqual([]);

    const matchingOccurrenceId = await emitMessageAdded({
      accountId: LISTENED_CONNECTED_ACCOUNT_ID,
      text: 'urgent on the listened account',
    });

    expect(await findWorkflowRunOccurrenceIds()).toEqual([
      matchingOccurrenceId,
    ]);
  });

  it('runs a logic function only for the occurrences the condition of its trigger row matches', async () => {
    const executionCountBefore = readLogicFunctionExecutions().length;

    expect(executionCountBefore).toBe(3);

    // A manifest cannot declare a condition on an app event trigger
    await globalThis.testDataSource.query(
      `UPDATE core."trigger" SET settings = settings || $2::jsonb WHERE "universalIdentifier" = $1`,
      [
        getLogicFunctionTriggerUniversalIdentifier({
          applicationUniversalIdentifier: TEST_APP_ID,
          logicFunctionUniversalIdentifier: ON_MESSAGE_ADDED_FUNCTION_ID,
          triggerType: 'APP_EVENT',
        }),
        JSON.stringify({
          conditionTree: URGENT_TEXT_CONDITION,
          connectedAccountId: OTHER_CONNECTED_ACCOUNT_ID,
        }),
      ],
    );
    await global.workflowTestServices.workspaceCache.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatTriggerMaps'],
    );

    await emitMessageAdded({
      accountId: OTHER_CONNECTED_ACCOUNT_ID,
      text: 'nothing special',
    });
    await emitMessageAdded({
      accountId: LISTENED_CONNECTED_ACCOUNT_ID,
      text: 'urgent on an account the function does not name',
    });

    expect(readLogicFunctionExecutions()).toHaveLength(executionCountBefore);

    const matchingOccurrenceId = await emitMessageAdded({
      accountId: OTHER_CONNECTED_ACCOUNT_ID,
      text: 'urgent for the function',
    });

    expect(
      readLogicFunctionExecutions()
        .slice(executionCountBefore)
        .map(({ id }) => id),
    ).toEqual([matchingOccurrenceId]);
  });
});
