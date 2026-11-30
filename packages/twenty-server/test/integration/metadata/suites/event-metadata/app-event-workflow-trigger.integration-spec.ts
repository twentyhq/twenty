import gql from 'graphql-tag';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { workflowGraphqlRequest } from 'test/integration/graphql/suites/workflow/utils/workflow-graphql-request.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { emitAppEventQueryFactory } from 'test/integration/metadata/suites/event-metadata/utils/emit-app-event-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { type EventManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID, WorkflowActionType } from 'twenty-shared/workflow';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: {
    type: 'object',
    properties: { text: { type: 'string', label: 'Text' } },
  },
};

type WorkflowRun = {
  status: string;
  state: { stepInfos: Record<string, { result?: unknown }> };
};

const findWorkflowRuns = async (
  coreWorkflowId: string,
): Promise<WorkflowRun[]> => {
  const response = await workflowGraphqlRequest(
    `query WorkflowRuns($coreWorkflowId: UUID!) {
      workflowRuns(filter: { coreWorkflowId: { eq: $coreWorkflowId } }) {
        edges { node { status state } }
      }
    }`,
    { coreWorkflowId },
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.workflowRuns.edges.map(
    ({ node }: { node: WorkflowRun }) => node,
  );
};

describe('workflows triggered by an app event (e2e)', () => {
  let applicationToken: string;
  let coreWorkflowId: string | undefined;

  beforeAll(async () => {
    jest.useRealTimers();

    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing workflow app event triggers',
      sourcePath: 'test-app-event-workflow-triggers',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: { events: [MESSAGE_ADDED_EVENT] },
      }),
      expectToFail: false,
    });

    const [application] = await globalThis.testDataSource.query(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1`,
      [TEST_APP_ID],
    );

    applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: application.id,
    });

    const createdCoreWorkflow = await createCoreWorkflow({
      name: 'Runs on an app event',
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
          outputSchema: {},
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
    if (isDefined(coreWorkflowId)) {
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  }, 120000);

  it('lists the event for the workflow builder', async () => {
    const response = await makeMetadataApiRequest({
      query: gql`
        query {
          findManyEventMetadata {
            universalIdentifier
            label
            schema
          }
        }
      `,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.findManyEventMetadata).toContainEqual({
      universalIdentifier: MESSAGE_ADDED_EVENT_ID,
      label: 'Message added',
      schema: MESSAGE_ADDED_EVENT.schema,
    });
  });

  it('runs the workflow with the occurrence when the event is emitted', async () => {
    const response = await makeMetadataApiRequest(
      emitAppEventQueryFactory({
        input: { event: 'messageAdded', properties: { text: 'Hello' } },
      }),
      applicationToken,
    );

    expect(response.body.errors).toBeUndefined();

    const { id, occurredAt } = response.body.data.emitAppEvent;

    const createdCoreWorkflowId = coreWorkflowId;

    if (!isDefined(createdCoreWorkflowId)) {
      throw new Error('The workflow was not created');
    }

    let workflowRun: WorkflowRun | undefined;

    await expectEventually(async () => {
      [workflowRun] = await findWorkflowRuns(createdCoreWorkflowId);

      expect(workflowRun?.status).toBe('COMPLETED');
    });

    expect(workflowRun?.state.stepInfos[TRIGGER_STEP_ID]?.result).toEqual({
      id,
      type: 'messageAdded',
      occurredAt,
      properties: { text: 'Hello' },
    });
  });
});
