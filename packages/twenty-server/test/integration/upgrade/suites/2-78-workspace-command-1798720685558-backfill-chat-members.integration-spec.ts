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

import { v5 } from 'uuid';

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

const SWITCH_TO_CHAT_RULES_COMMAND_NAME =
  '2.72.0_SwitchRemainingWorkspacesToChatAccessRulesCommand_1797087157000';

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

const writeRulesAt = async (lastCommandName: string) => {
  setLastUpgradeCommand(lastCommandName);
  await getAppProviderByClassName<InboxThreadRuleSyncService>(
    'InboxThreadRuleSyncService',
  ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
  await waitForChatAccessRuleSync();
};

const readMovedToRulesAt = async (): Promise<string> => {
  const roles = await global.testDataSource.query(
    `SELECT "universalIdentifier" FROM core.role WHERE "workspaceId" = $1`,
    [SEED_APPLE_WORKSPACE_ID],
  );
  const [{ movedToRulesAt }] = await global.testDataSource.query(
    `SELECT min("createdAt")::text AS "movedToRulesAt" FROM core."rowLevelPermissionRule"
     WHERE "workspaceId" = $1 AND "universalIdentifier" = ANY($2::uuid[])`,
    [
      SEED_APPLE_WORKSPACE_ID,
      roles.map(({ universalIdentifier }: { universalIdentifier: string }) =>
        v5('agentChatThread:owner:rule', universalIdentifier),
      ),
    ],
  );

  return movedToRulesAt;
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

    await writeRulesAt(SWITCH_TO_CHAT_RULES_COMMAND_NAME);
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

    await writeRulesAt(SWITCH_TO_CHAT_RULES_COMMAND_NAME);
    await insertJonyParticipant({ threadId });
    expect(await listJonyThreadIds()).toContain(threadId);

    setLastUpgradeCommand(REMOVE_RULE_COMMAND_NAME);
    await getAppProviderByClassName<InboxThreadRuleSyncService>(
      'InboxThreadRuleSyncService',
    ).syncWorkspace(SEED_APPLE_WORKSPACE_ID);
    await waitForChatAccessRuleSync();

    expect(await listJonyThreadIds()).not.toContain(threadId);
  });

  it('keeps the rule in a workspace that has not reached the backfill, even when it had none', async () => {
    const threadId = await createTestThread();

    await writeRulesAt(REMOVE_RULE_COMMAND_NAME);
    await insertJonyParticipant({ threadId });
    expect(await listJonyThreadIds()).not.toContain(threadId);

    await writeRulesAt(SWITCH_TO_CHAT_RULES_COMMAND_NAME);

    expect(await listJonyThreadIds()).toContain(threadId);
  });

  it('ignores commands of a newer version it does not know', async () => {
    const threadId = await createTestThread();

    await writeRulesAt(REMOVE_RULE_COMMAND_NAME);
    await insertJonyParticipant({ threadId });
    await writeRulesAt('99.0.0_UnknownCommand_9999999999999');

    expect(await listJonyThreadIds()).not.toContain(threadId);
  });

  describe('chats shared before the move to access rules', () => {
    afterEach(async () => {
      await global.testDataSource.query(
        `DELETE FROM core."upgradeMigration" WHERE "workspaceId" = $1 AND name = $2`,
        [SEED_APPLE_WORKSPACE_ID, SWITCH_TO_CHAT_RULES_COMMAND_NAME],
      );
      await global.testDataSource.query(
        `DELETE FROM core."featureFlag" WHERE "workspaceId" = $1 AND key = 'IS_AGENT_CHAT_RULE_ACCESS_ENABLED'`,
        [SEED_APPLE_WORKSPACE_ID],
      );
    });

    const recordUpgradeMove = (movedToRulesAt: string) =>
      global.testDataSource.query(
        `INSERT INTO core."upgradeMigration" ("workspaceId", name, status, attempt, "executedByVersion", "isInitial", "createdAt")
         VALUES ($1, $2, 'completed', 1, '2.72.0', false, $3::timestamptz + interval '1 minute')`,
        [
          SEED_APPLE_WORKSPACE_ID,
          SWITCH_TO_CHAT_RULES_COMMAND_NAME,
          movedToRulesAt,
        ],
      );
    const recordSwitchCommandMove = (movedToRulesAt: string) =>
      global.testDataSource.query(
        `INSERT INTO core."featureFlag" ("workspaceId", key, value, "createdAt", "updatedAt")
         VALUES ($1, 'IS_AGENT_CHAT_RULE_ACCESS_ENABLED', true, $2, $2)`,
        [SEED_APPLE_WORKSPACE_ID, movedToRulesAt],
      );

    it.each([
      { path: 'the 2.72 upgrade', recordMove: recordUpgradeMove },
      { path: 'the switch command', recordMove: recordSwitchCommandMove },
    ])(
      'stay with a member who reopened them after $path',
      async ({ recordMove }) => {
        const [reopenedThreadId, viewedThreadId] = [
          await createTestThread(),
          await createTestThread(),
        ];
        const movedToRulesAt = await readMovedToRulesAt();

        await recordMove(movedToRulesAt);
        await insertJonyParticipant({ threadId: reopenedThreadId });
        await insertJonyParticipant({ threadId: viewedThreadId });
        await global.testDataSource.query(
          `UPDATE ${SCHEMA}."inboxThreadParticipant"
           SET "createdAt" = $1::timestamptz + CASE "threadId" WHEN $2 THEN interval '30 seconds' ELSE interval '1 hour' END,
             "isSubscribed" = true
           WHERE "threadId" = ANY(ARRAY[$2, $3]::uuid[]) AND "workspaceMemberId" = $4`,
          [movedToRulesAt, reopenedThreadId, viewedThreadId, JONY],
        );

        setLastUpgradeCommand(
          BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME,
          'failed',
        );
        await getAppProviderByClassName<BackfillChatMembersCommand>(
          'BackfillChatMembersCommand',
        ).runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

        expect(
          (await readThreadActivity(reopenedThreadId)).writerWorkspaceMemberIds,
        ).toEqual([JONY]);
        expect(
          (await readThreadActivity(viewedThreadId)).writerWorkspaceMemberIds ??
            [],
        ).toEqual([]);
      },
    );
  });
});
