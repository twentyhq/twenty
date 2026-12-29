import { randomUUID } from 'node:crypto';

import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { deleteUserFromWorkspace } from 'test/integration/graphql/suites/user-session/utils/delete-user-from-workspace.util';
import { signUpInWorkspaceAndGetAccessToken } from 'test/integration/graphql/utils/sign-up-in-workspace-and-get-access-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { type ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { type ConversationTriggerSchedule } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-schedule.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const buildMemberAuthContext = (userWorkspaceId: string) =>
  ({
    type: 'user',
    workspace: { id: SEED_APPLE_WORKSPACE_ID },
    userWorkspaceId,
  }) as UserWorkspaceAuthContext;

const IN_AN_HOUR: ConversationTriggerSchedule = {
  type: 'ONCE',
  settings: { at: new Date(Date.now() + 60 * 60 * 1000).toISOString() },
  expiresAt: null,
};

const EVERY_MONDAY: ConversationTriggerSchedule = {
  type: 'CRON',
  settings: { pattern: '0 9 * * 1' },
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
};

const findRows = (inboxThreadId: string) =>
  global.testDataSource.query(
    `SELECT type, settings, "targetSettings", "isPrivate", "createdByUserWorkspaceId", "expiresAt"
     FROM core."trigger" WHERE "inboxThreadId" = $1 ORDER BY type`,
    [inboxThreadId],
  );

const findWorkspaceIdsOfNextTick = async () => {
  const bulkAdd = jest
    .spyOn(
      global.app.get<MessageQueueService>(
        getQueueToken(MessageQueue.triggerQueue),
        { strict: false },
      ),
      'bulkAdd',
    )
    .mockResolvedValue({ jobs: [], availableBytes: null });

  await getAppProviderByClassName<TriggerDispatchWorkspaceService>(
    'TriggerDispatchWorkspaceService',
  ).enqueueDueCronTriggerDispatches();

  const workspaceIds = bulkAdd.mock.calls.flatMap(([, jobs]) =>
    jobs.map(({ workspaceId }) => workspaceId),
  );

  bulkAdd.mockRestore();

  return workspaceIds;
};

describe('triggers of a conversation', () => {
  let service: ConversationTriggerService;

  const createTrigger = ({
    inboxThreadId,
    schedule,
    userWorkspaceId = USER_WORKSPACE_DATA_SEED_IDS.JANE,
  }: {
    inboxThreadId: string;
    schedule: ConversationTriggerSchedule;
    userWorkspaceId?: string;
  }) =>
    service.createConversationTrigger({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      inboxThreadId,
      schedule,
      instructions: 'Tell me if Acme replied',
      applicationId: null,
      authContext: buildMemberAuthContext(userWorkspaceId),
    });

  beforeAll(() => {
    service = getAppProviderByClassName<ConversationTriggerService>(
      'ConversationTriggerService',
    );
  });

  it('are private to the member who created them, and removable one by one', async () => {
    const inboxThreadId = randomUUID();
    const once = await createTrigger({ inboxThreadId, schedule: IN_AN_HOUR });
    const everyMonday = await createTrigger({
      inboxThreadId,
      schedule: EVERY_MONDAY,
    });
    const ownedByJane = {
      isPrivate: true,
      createdByUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      targetSettings: {
        instructions: 'Tell me if Acme replied',
        applicationId: null,
      },
    };

    expect(await findRows(inboxThreadId)).toEqual([
      { ...ownedByJane, ...EVERY_MONDAY },
      { ...ownedByJane, ...IN_AN_HOUR },
    ]);

    const authContext = buildMemberAuthContext(
      USER_WORKSPACE_DATA_SEED_IDS.JANE,
    );

    await service.deleteConversationTriggers({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      flatTriggers: [once],
      authContext,
    });

    const remainingTriggers = await service.findOwnConversationTriggers({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      inboxThreadId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
    });

    expect(remainingTriggers.map(({ id }) => id)).toEqual([everyMonday.id]);

    await service.deleteConversationTriggers({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      flatTriggers: remainingTriggers,
      authContext,
    });

    expect(await findRows(inboxThreadId)).toEqual([]);
  });

  it('get their workspace ticked when the only one fires once', async () => {
    const once = await createTrigger({
      inboxThreadId: randomUUID(),
      schedule: IN_AN_HOUR,
    });

    expect(await findWorkspaceIdsOfNextTick()).toContain(
      SEED_APPLE_WORKSPACE_ID,
    );

    await service.deleteConversationTriggers({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      flatTriggers: [once],
      authContext: buildMemberAuthContext(USER_WORKSPACE_DATA_SEED_IDS.JANE),
    });

    expect(await findWorkspaceIdsOfNextTick()).not.toContain(
      SEED_APPLE_WORKSPACE_ID,
    );
  });

  it('cannot fire more than once an hour', async () => {
    const inboxThreadId = randomUUID();

    await expect(
      createTrigger({
        inboxThreadId,
        schedule: { ...EVERY_MONDAY, settings: { pattern: '*/5 * * * *' } },
      }),
    ).rejects.toThrow();

    expect(await findRows(inboxThreadId)).toEqual([]);
  });

  it('go with the member they act as instead of passing to a successor', async () => {
    const inboxThreadId = randomUUID();
    const email = `conversation-trigger-${randomUUID()}@example.com`;
    const token = await signUpInWorkspaceAndGetAccessToken(email);
    const { data } = await currentUser({
      token,
      gqlFields: 'workspaceMember { id }',
      expectToFail: false,
    });
    const [{ id: userWorkspaceId }] = await global.testDataSource.query(
      `SELECT "userWorkspace".id FROM core."userWorkspace" "userWorkspace"
       JOIN core."user" "user" ON "user".id = "userWorkspace"."userId"
       WHERE "user".email = $1 AND "userWorkspace"."workspaceId" = $2`,
      [email, SEED_APPLE_WORKSPACE_ID],
    );

    await createTrigger({
      inboxThreadId,
      schedule: EVERY_MONDAY,
      userWorkspaceId,
    });
    await deleteUserFromWorkspace({
      input: {
        workspaceMemberIdToDelete: data.currentUser.workspaceMember.id,
      },
      expectToFail: false,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(await findRows(inboxThreadId)).toEqual([]);
    expect(
      await service.findOwnConversationTriggers({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        inboxThreadId,
        userWorkspaceId,
      }),
    ).toEqual([]);
  });
});
