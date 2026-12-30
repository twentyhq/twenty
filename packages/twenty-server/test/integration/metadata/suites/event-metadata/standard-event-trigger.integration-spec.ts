import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { activateCoreWorkflowVersion } from 'test/integration/graphql/suites/workflow/utils/activate-core-workflow-version.util';
import {
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { signInWithCookieCapture } from 'test/integration/graphql/suites/auth/user-sessions/utils/sign-in-with-cookie-capture.util';
import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { createTrigger } from 'test/integration/metadata/suites/trigger/utils/create-trigger.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { AUTH_SESSION_EVENT } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/auth-session/auth-session';
import { type AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const AUTH_SESSION_IDENTIFIER =
  STANDARD_EVENT_METADATA_DEFINITIONS.authSession.universalIdentifier;
const USER_SIGNED_UP_IDENTIFIER =
  STANDARD_EVENT_METADATA_DEFINITIONS.userSignedUp.universalIdentifier;
const RECORD_CREATED_IDENTIFIER =
  STANDARD_EVENT_METADATA_DEFINITIONS.recordCreated.universalIdentifier;

const findEventListeners = async (token?: string) => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        query EventListeners($eventUniversalIdentifier: UUID!) {
          eventListeners(eventUniversalIdentifier: $eventUniversalIdentifier) {
            name
            isActive
            agentId
            workflowId
          }
        }
      `,
      variables: { eventUniversalIdentifier: AUTH_SESSION_IDENTIFIER },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.eventListeners;
};

const buildTriggerSupportByEventName = async (token?: string) => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        query EventTypes {
          findManyEventMetadata {
            name
            supportsTriggers
            canStartTrigger
          }
        }
      `,
    },
    token,
  );
  const eventTypes: {
    name: string;
    supportsTriggers: boolean;
    canStartTrigger: boolean;
  }[] = response.body.data.findManyEventMetadata;

  return Object.fromEntries(
    eventTypes.map(({ name, ...eventType }) => [name, eventType]),
  );
};

describe("triggers on Twenty's own events (e2e)", () => {
  const agentLabel = `Sign-in watcher ${randomUUID().slice(0, 8)}`;
  let agentId: string;

  const setIsAgentPrivate = (isPrivate: boolean) =>
    updateOneAgent({
      expectToFail: false,
      input: { id: agentId, isPrivate },
    });

  const createSignInTrigger = (
    args: { token?: string; expectToFail?: boolean } = {},
  ) =>
    createTrigger({
      input: {
        agentId,
        type: 'APP_EVENT',
        settings: { eventUniversalIdentifier: AUTH_SESSION_IDENTIFIER },
      },
      ...args,
    });

  beforeAll(async () => {
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: agentLabel,
        prompt: 'Report sign-ins',
        modelId: TEST_AI_MODEL_ID,
      },
    });

    agentId = data.createOneAgent.id;
    await setIsAgentPrivate(false);
    await createSignInTrigger();
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(async () => {
    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
  });

  const spyOnAgentRun = () =>
    jest
      .spyOn(
        getAppProviderByClassName<AgentTriggerRunnerService>(
          'AgentTriggerRunnerService',
        ),
        'run',
      )
      .mockResolvedValue(undefined);

  it('starts the trigger when someone signs in, and says who did', async () => {
    const runSpy = spyOnAgentRun();

    await signInWithCookieCapture();
    await waitForAllJobsToFinish();

    await expectEventually(() => {
      expect(runSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: {
            type: 'APP_EVENT',
            occurrence: expect.objectContaining({
              type: 'authSession',
              properties: expect.objectContaining({
                actorUserId: USER_DATA_SEED_IDS.TIM,
              }),
            }),
          },
        }),
      );
    });
  });

  it('starts the trigger of the workspace someone signs up in', async () => {
    const runSpy = spyOnAgentRun();
    const { data: triggerData } = await createTrigger({
      input: {
        agentId,
        type: 'APP_EVENT',
        settings: { eventUniversalIdentifier: USER_SIGNED_UP_IDENTIFIER },
      },
    });

    expect(triggerData.createTrigger).toBeDefined();

    const token = await signUpInWorkspaceAndGetAccessToken(
      `sign-up-trigger-${randomUUID()}@example.com`,
    );
    const { data } = await currentUser({
      token,
      gqlFields: 'id workspaceMember { id }',
      expectToFail: false,
    });

    await waitForAllJobsToFinish();
    await expectEventually(() => {
      expect(runSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: {
            type: 'APP_EVENT',
            occurrence: expect.objectContaining({
              type: 'userSignedUp',
              properties: { actorUserId: data.currentUser.id },
            }),
          },
        }),
      );
    });

    await deleteUserFromWorkspace({
      input: {
        workspaceMemberIdToDelete: data.currentUser.workspaceMember.id,
      },
      expectToFail: false,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
  });

  it('does not start the trigger from an event a client reports', async () => {
    const runSpy = spyOnAgentRun();

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation TrackAnalytics($event: String, $properties: JSON) {
          trackAnalytics(type: TRACK, event: $event, properties: $properties) {
            success
          }
        }
      `,
      variables: {
        event: AUTH_SESSION_EVENT,
        properties: { action: 'forged', message: 'forged' },
      },
    });

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();

    expect(runSpy).not.toHaveBeenCalled();
  });

  it('refuses a record event, which has a trigger type of its own', async () => {
    const { errors } = await createTrigger({
      input: {
        agentId,
        type: 'APP_EVENT',
        settings: { eventUniversalIdentifier: RECORD_CREATED_IDENTIFIER },
      },
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors?.[0].message).toMatch(/App event .* was not found/);
  });

  it('lists what listens, and which events the caller may listen to', async () => {
    expect(await findEventListeners()).toEqual([
      { name: agentLabel, isActive: true, agentId, workflowId: null },
    ]);
    expect(await buildTriggerSupportByEventName()).toMatchObject({
      authSession: { supportsTriggers: true, canStartTrigger: true },
      recordCreated: { supportsTriggers: false, canStartTrigger: false },
    });
  });

  const createSignInWorkflow = async (token?: string) => {
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: 'On sign-in',
      token,
    });

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Sign-in and sessions',
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: AUTH_SESSION_IDENTIFIER,
          outputSchema: {},
        },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
      token,
    });
    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'EMPTY',
      token,
    });

    return { coreWorkflowId, coreWorkflowVersionId };
  };

  it('activates a workflow and lists it', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createSignInWorkflow();
    const { errors } = await activateCoreWorkflowVersion({
      input: { coreWorkflowVersionId },
    });

    expect(errors).toBeUndefined();
    expect(await findEventListeners()).toContainEqual({
      name: 'On sign-in',
      isActive: true,
      agentId: null,
      workflowId: coreWorkflowId,
    });

    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
  });

  describe('for a member without the Security permission', () => {
    let memberRoleId: string;
    let builderRoleId: string;

    const assignRoleToJony = (roleId: string) =>
      updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          roleId,
        },
      });

    beforeAll(async () => {
      memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
      const { data } = await createOneRole({
        expectToFail: false,
        input: {
          label: `Automation builder ${randomUUID().slice(0, 8)}`,
          canUpdateAllSettings: false,
          canReadAllObjectRecords: true,
          canAccessAllApplications: true,
        },
      });

      builderRoleId = data.createOneRole.id;
      await upsertPermissionFlags({
        expectToFail: false,
        input: {
          roleId: builderRoleId,
          permissionFlagKeys: [
            ItemPermissionFlag.AGENT_READ,
            ItemPermissionFlag.AGENT_UPDATE,
            ItemPermissionFlag.WORKFLOW_READ,
            ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE,
            ItemPermissionFlag.WORKFLOW_CREATE,
            ItemPermissionFlag.WORKFLOW_UPDATE,
            ItemPermissionFlag.WORKFLOW_DELETE,
          ],
        },
      });
      await assignRoleToJony(builderRoleId);
    });

    afterAll(async () => {
      await assignRoleToJony(memberRoleId);
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: builderRoleId },
      });
    });

    it('refuses the trigger although they may change the agent', async () => {
      const token = APPLE_JONY_MEMBER_ACCESS_TOKEN;

      expect(await buildTriggerSupportByEventName(token)).toMatchObject({
        authSession: { supportsTriggers: true, canStartTrigger: false },
      });

      const { errors } = await createSignInTrigger({
        token,
        expectToFail: true,
      });

      expect(errors).toHaveLength(1);
      expect(errors?.[0].message).toMatch(/App event .* was not found/);
      expect(await findEventListeners(token)).toHaveLength(1);

      const { errors: allowedErrors } = await createTrigger({
        input: {
          agentId,
          type: 'CRON',
          settings: { pattern: '0 9 * * *' },
        },
        token,
      });

      expect(allowedErrors).toBeUndefined();
    });

    it('leaves out the private agent of someone else', async () => {
      await setIsAgentPrivate(true);

      expect(await findEventListeners()).toHaveLength(1);
      expect(await findEventListeners(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toEqual(
        [],
      );

      await setIsAgentPrivate(false);
    });

    it('refuses to activate a workflow', async () => {
      const token = APPLE_JONY_MEMBER_ACCESS_TOKEN;
      const { coreWorkflowId, coreWorkflowVersionId } =
        await createSignInWorkflow(token);
      const { errors } = await activateCoreWorkflowVersion({
        input: { coreWorkflowVersionId },
        token,
        expectToFail: true,
      });

      expect(errors?.[0].extensions.code).toBe('FORBIDDEN');

      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId], token });
    });

    it('leaves out an agent they may not read', async () => {
      await upsertPermissionFlags({
        expectToFail: false,
        input: {
          roleId: builderRoleId,
          permissionFlagKeys: [ItemPermissionFlag.WORKFLOW_READ],
        },
      });

      expect(await findEventListeners()).toHaveLength(1);
      expect(await findEventListeners(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toEqual(
        [],
      );
    });
  });
});
