import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { emitAppEventQueryFactory } from 'test/integration/metadata/suites/event-metadata/utils/emit-app-event-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  type EventManifest,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';
import { v4 as uuidv4 } from 'uuid';

import { type AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const MESSAGE_ADDED_EVENT_ID = uuidv4();
const AGENT_ID = uuidv4();
const TRIGGER_ID = uuidv4();

const MESSAGE_ADDED_EVENT: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_ID,
  name: 'messageAdded',
  label: 'Message added',
  schema: {
    type: 'object',
    properties: { text: { type: 'string' } },
  },
};

describe('agents triggered by an app event (e2e)', () => {
  let applicationToken: string;

  const syncWithTrigger = ({
    eventUniversalIdentifier,
    expectToFail = false,
  }: {
    eventUniversalIdentifier: string;
    expectToFail?: boolean;
  }) =>
    syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          events: [MESSAGE_ADDED_EVENT],
          agents: [
            {
              universalIdentifier: AGENT_ID,
              name: 'reply-assistant',
              label: 'Reply assistant',
              prompt: 'Reply to new messages.',
              triggers: [
                {
                  universalIdentifier: TRIGGER_ID,
                  type: 'EVENT',
                  settings: { on: 'appEvent', eventUniversalIdentifier },
                  instructions: 'Reply to this message',
                },
              ],
            },
          ],
        },
      }),
      expectToFail,
    });

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing agent app event triggers',
      sourcePath: 'test-app-event-agent-triggers',
    });

    await syncWithTrigger({ eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID });

    const [application] = await globalThis.testDataSource.query(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1`,
      [TEST_APP_ID],
    );

    applicationToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: application.id,
    });
  }, 180000);

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  }, 120000);

  it('stores the trigger as an app event trigger', async () => {
    const triggerRows = await globalThis.testDataSource.query(
      `SELECT "trigger".type, "trigger"."isActive", "trigger".settings, "trigger"."targetSettings"
       FROM core."trigger" "trigger"
       JOIN core."agent" agent ON agent.id = "trigger"."agentId"
       WHERE agent."universalIdentifier" = $1`,
      [AGENT_ID],
    );

    expect(triggerRows).toEqual([
      {
        type: 'APP_EVENT',
        isActive: true,
        settings: { eventUniversalIdentifier: MESSAGE_ADDED_EVENT_ID },
        targetSettings: { instructions: 'Reply to this message' },
      },
    ]);
  });

  it('dispatches the occurrence to the agent trigger runner when the event is emitted', async () => {
    const runSpy = jest
      .spyOn(
        getAppProviderByClassName<AgentTriggerRunnerService>(
          'AgentTriggerRunnerService',
        ),
        'run',
      )
      .mockResolvedValue(undefined);

    const response = await makeMetadataApiRequest(
      emitAppEventQueryFactory({
        input: { event: 'messageAdded', properties: { text: 'Hello' } },
      }),
      applicationToken,
    );

    expect(response.body.errors).toBeUndefined();

    const { id, occurredAt } = response.body.data.emitAppEvent;

    await waitForAllJobsToFinish();

    await expectEventually(() => {
      expect(runSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          triggerId: getAgentTriggerUniversalIdentifier({
            applicationUniversalIdentifier: TEST_APP_ID,
            agentUniversalIdentifier: AGENT_ID,
            agentTriggerId: TRIGGER_ID,
          }),
          payload: {
            type: 'APP_EVENT',
            occurrence: {
              id,
              type: 'messageAdded',
              occurredAt,
              properties: { text: 'Hello' },
            },
          },
        }),
      );
    });
  });

  it('refuses a trigger on an event the application does not declare', async () => {
    const undeclaredEventUniversalIdentifier = uuidv4();

    const { errors } = await syncWithTrigger({
      eventUniversalIdentifier: undeclaredEventUniversalIdentifier,
      expectToFail: true,
    });

    expect(errors?.[0]?.message).toContain(
      `is triggered by event "${undeclaredEventUniversalIdentifier}", which this application does not declare`,
    );
  });
});
