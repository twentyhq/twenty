import { randomUUID } from 'node:crypto';

import request from 'supertest';
import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { waitForWorkflowCompletion } from 'test/integration/graphql/suites/workflow/utils/workflow-run-test.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { type ConversationTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-runner.service';
import { type ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { type SubscriberMembershipService } from 'src/engine/subscriptions/subscriber-membership.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const suspendJony = () =>
  setUserWorkspaceSuspendedAt({
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    suspendedAt: new Date(),
  });

const reactivateJony = () =>
  setUserWorkspaceSuspendedAt({
    userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    suspendedAt: null,
  });

describe('background work of a suspended member', () => {
  afterEach(reactivateJony);

  describe('a workflow that runs as them', () => {
    const companyName = `Suspended member ${randomUUID()}`;
    let coreWorkflowId: string;

    const runWorkflow = async () => {
      const response = await request(`http://localhost:${APP_PORT}`).get(
        `/webhooks/workflows/${SEED_APPLE_WORKSPACE_ID}/${coreWorkflowId}`,
      );

      expect(response.body.success).toBe(true);

      return waitForWorkflowCompletion(response.body.workflowRunId);
    };

    beforeAll(async () => {
      const workflow = await createCoreWorkflow({ name: companyName });
      const { coreWorkflowVersionId } = workflow;

      coreWorkflowId = workflow.coreWorkflowId;

      await updateCoreWorkflowVersionTrigger({
        coreWorkflowVersionId,
        trigger: {
          name: 'Trigger',
          type: 'WEBHOOK',
          settings: {
            outputSchema: {},
            httpMethod: 'GET',
            authentication: null,
          },
          nextStepIds: [],
          position: { x: 0, y: 0 },
        },
      });

      const createStep = await createCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        stepType: 'CREATE_RECORD',
        parentStepId: 'trigger',
      });

      await updateCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        step: {
          ...createStep,
          settings: {
            ...createStep.settings,
            input: {
              objectName: 'company',
              objectRecord: { name: companyName },
            },
          },
        },
      });
      await activateCoreWorkflowVersion({ coreWorkflowVersionId });
      await global.testDataSource.query(
        `UPDATE core."workflow" SET "createdByUserWorkspaceId" = $2, "runAs" = $3 WHERE id = $1`,
        [
          coreWorkflowId,
          USER_WORKSPACE_DATA_SEED_IDS.JONY,
          JSON.stringify({
            authority: {
              type: 'workspaceMember',
              workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
            },
            limits: [],
          }),
        ],
      );
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
    });

    afterAll(async () => {
      await global.testDataSource.query(
        `DELETE FROM "${SCHEMA}"."workflowRun" WHERE "coreWorkflowId" = $1`,
        [coreWorkflowId],
      );
      await global.testDataSource.query(
        `DELETE FROM "${SCHEMA}"."company" WHERE name = $1`,
        [companyName],
      );
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    });

    it('fails during the suspension and runs again once it is lifted', async () => {
      await suspendJony();
      expect((await runWorkflow())?.status).toBe('FAILED');

      await reactivateJony();
      expect((await runWorkflow())?.status).toBe('COMPLETED');
    });
  });

  it('keeps the schedules of their conversations, unlike those of a member who lost the conversation', async () => {
    const triggerService =
      getAppProviderByClassName<ConversationTriggerService>(
        'ConversationTriggerService',
      );
    const inboxThreadId = randomUUID();

    await triggerService.createConversationTrigger({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      inboxThreadId,
      schedule: {
        type: 'CRON',
        settings: { pattern: '0 9 * * 1' },
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      instructions: 'Tell me if Acme replied',
      applicationId: null,
      authContext: {
        type: 'user',
        workspace: { id: SEED_APPLE_WORKSPACE_ID },
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
      } as UserWorkspaceAuthContext,
    });

    const findTriggers = () =>
      global.testDataSource.query(
        `SELECT "universalIdentifier" FROM core."trigger" WHERE "inboxThreadId" = $1`,
        [inboxThreadId],
      );
    const [{ universalIdentifier }] = await findTriggers();
    const runTrigger = () =>
      getAppProviderByClassName<ConversationTriggerRunnerService>(
        'ConversationTriggerRunnerService',
      ).run({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        triggerUniversalIdentifier: universalIdentifier,
        occurredAt: new Date().toISOString(),
      });

    await suspendJony();
    await runTrigger();
    expect(await findTriggers()).toHaveLength(1);

    // The conversation does not exist, so the trigger goes as soon as its member is back
    await reactivateJony();
    await runTrigger();
    expect(await findTriggers()).toHaveLength(0);
  });

  it('leaves them out of the members a conversation can reach', async () => {
    const memberIds = [
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    ];
    const findReachableMemberIds = async () => [
      ...(await getAppProviderByClassName<InboxSharingService>(
        'InboxSharingService',
      ).findParticipantIdsWithAiAccess({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        memberIds,
      })),
    ];

    expect(await findReachableMemberIds()).toEqual(memberIds);

    await suspendJony();
    expect(await findReachableMemberIds()).toEqual([
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    ]);
  });

  it('ends the live subscriptions they had open', async () => {
    const membershipService =
      getAppProviderByClassName<SubscriberMembershipService>(
        'SubscriberMembershipService',
      );

    expect(
      await membershipService.hasEnded(USER_WORKSPACE_DATA_SEED_IDS.JONY),
    ).toBe(false);

    await suspendJony();
    expect(
      await membershipService.hasEnded(USER_WORKSPACE_DATA_SEED_IDS.JONY),
    ).toBe(true);
    expect(await membershipService.hasEnded(undefined)).toBe(false);
  });
});
