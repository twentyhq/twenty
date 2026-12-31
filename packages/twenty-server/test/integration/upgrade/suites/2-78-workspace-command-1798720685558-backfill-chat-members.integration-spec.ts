import {
  SCHEMA,
  waitForChatAccessRuleSync,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import {
  readThreadActivity,
  setUpChatThreadParticipantTests,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';

import { type BackfillChatMembersCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798720685558-backfill-chat-members.command';
import { BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/backfill-chat-members-upgrade-command-name.constant';
import { type RemoveChatParticipantAccessRuleCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798720704175-remove-chat-participant-access-rule.command';
import { type UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { type InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { type InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const { JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

const REMOVE_RULE_COMMAND_NAME =
  '2.78.0_RemoveChatParticipantAccessRuleCommand_1798720704175';

const RUN_ON_WORKSPACE_ARGS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};

const setLastUpgradeCommand = (
  name: string,
  status: 'completed' | 'failed' = 'completed',
) =>
  jest
    .spyOn(
      getAppProviderByClassName<UpgradeMigrationService>(
        'UpgradeMigrationService',
      ),
      'getWorkspaceLastAttemptedCommandName',
    )
    .mockResolvedValue(
      new Map([
        [
          SEED_APPLE_WORKSPACE_ID,
          {
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            name,
            status,
            executedByVersion: '2.78.0',
            errorMessage: null,
            createdAt: new Date(),
            isInitial: false,
          },
        ],
      ]),
    );

const writeParticipantRule = async () => {
  const ruleSyncService = getAppProviderByClassName<InboxThreadRuleSyncService>(
    'InboxThreadRuleSyncService',
  );
  const participantRuleSpy = jest
    .spyOn(
      ruleSyncService as unknown as {
        isParticipantRuleKept: () => Promise<boolean>;
      },
      'isParticipantRuleKept',
    )
    .mockResolvedValue(true);

  await ruleSyncService.syncWorkspace(SEED_APPLE_WORKSPACE_ID);
  participantRuleSpy.mockRestore();
  await waitForChatAccessRuleSync();
};

const insertJonyParticipant = async ({
  threadId,
  columns = '',
  values = '',
}: {
  threadId: string;
  columns?: string;
  values?: string;
}) => {
  await global.testDataSource.query(
    `INSERT INTO ${SCHEMA}."inboxThreadParticipant" ("threadId", "workspaceMemberId", "isSubscribed"${columns})
     VALUES ($1, $2, false${values})`,
    [threadId, JONY],
  );
  await getAppProviderByClassName<InboxThreadAccessService>(
    'InboxThreadAccessService',
  ).recomputeThreadsAccess({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    threadIds: [threadId],
    participantIds: [],
    transactionScope: {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      executeRawQuery: (sql, parameters) =>
        global.testDataSource.query(sql, parameters),
    },
  });
};

const listJonyThreadIds = () =>
  listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN);

describe('2-78 workspace commands - chat members (integration)', () => {
  const { createTestThread } = setUpChatThreadParticipantTests();

  afterEach(async () => {
    setLastUpgradeCommand(REMOVE_RULE_COMMAND_NAME);
    await getAppProviderByClassName<InboxThreadRuleSyncService>(
      'InboxThreadRuleSyncService',
    ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
    await waitForChatAccessRuleSync();
    jest.restoreAllMocks();
  });

  it('keeps members in their chats at every step, and lets viewers go last', async () => {
    const [sharedThreadId, mentionedThreadId, viewedThreadId] = [
      await createTestThread(),
      await createTestThread(),
      await createTestThread(),
    ];

    await writeParticipantRule();
    await insertJonyParticipant({
      threadId: sharedThreadId,
      columns: ', "archivedAt"',
      values: ', now()',
    });
    await insertJonyParticipant({
      threadId: mentionedThreadId,
      columns: ', "lastMentionedAt"',
      values: ', now()',
    });
    await insertJonyParticipant({ threadId: viewedThreadId });

    expect(await listJonyThreadIds()).toEqual(
      expect.arrayContaining([
        sharedThreadId,
        mentionedThreadId,
        viewedThreadId,
      ]),
    );

    setLastUpgradeCommand(BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME, 'failed');

    for (let runIndex = 0; runIndex < 2; runIndex++) {
      await getAppProviderByClassName<BackfillChatMembersCommand>(
        'BackfillChatMembersCommand',
      ).runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
    }

    expect(
      (await readThreadActivity(sharedThreadId)).writerWorkspaceMemberIds,
    ).toEqual([JONY]);
    expect(
      (await readThreadActivity(mentionedThreadId)).writerWorkspaceMemberIds,
    ).toEqual([JONY]);
    expect(
      (await readThreadActivity(viewedThreadId)).writerWorkspaceMemberIds ?? [],
    ).toEqual([]);
    expect(await listJonyThreadIds()).toEqual(
      expect.arrayContaining([
        sharedThreadId,
        mentionedThreadId,
        viewedThreadId,
      ]),
    );

    setLastUpgradeCommand(BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME);
    await getAppProviderByClassName<RemoveChatParticipantAccessRuleCommand>(
      'RemoveChatParticipantAccessRuleCommand',
    ).runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    // Before the worker had a chance to run
    const threadIds = await listJonyThreadIds();

    expect(threadIds).toEqual(
      expect.arrayContaining([sharedThreadId, mentionedThreadId]),
    );
    expect(threadIds).not.toContain(viewedThreadId);
  });

  it('drops the rule an old worker wrote back in a workspace created past the backfill', async () => {
    const threadId = await createTestThread();

    await writeParticipantRule();
    await insertJonyParticipant({ threadId });
    expect(await listJonyThreadIds()).toContain(threadId);

    setLastUpgradeCommand(REMOVE_RULE_COMMAND_NAME);
    await getAppProviderByClassName<InboxThreadRuleSyncService>(
      'InboxThreadRuleSyncService',
    ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
    await waitForChatAccessRuleSync();

    expect(await listJonyThreadIds()).not.toContain(threadId);
  });
});
