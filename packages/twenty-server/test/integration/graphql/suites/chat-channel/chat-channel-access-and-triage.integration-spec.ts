import { randomUUID } from 'node:crypto';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { type InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import {
  setUpChatChannelTests,
  SCHEMA,
  CREATE_CHANNEL,
  DELETE_CHANNEL,
  CHANNEL_ROLES,
  CREATE_THREAD,
  MOVE_THREAD,
  SNOOZE_IN_CHANNEL,
  ASSIGN,
  CHANNEL_THREAD_IDS,
  buildFutureSnoozedUntil,
  runChannelInboxAction,
  runThreadMutation,
  runInboxAction,
  findChannelThreadIds,
  getChannelSummaries,
  getOpenThreadCount,
  readMemberCopy,
  readChannelState,
  listChannels,
  setRoleAllChannelsAccess,
  waitForChatAccessRuleSync,
  simulateNewMessageActivity,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { readInboxChannelRolePairs } from 'test/integration/graphql/suites/chat-channel/utils/read-inbox-channel-role-pairs.util';

const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

describe('Chat channel access and triage through the authenticated API', () => {
  const {
    createdThreadIds,
    createChannel,
    updateChannel,
    createThreadInChannel,
    closeMemberAllChannelsAccess,
  } = setUpChatChannelTests();

  afterEach(async () => {
    const { inboxChannelRoles, rolePermissionFlags } =
      await readInboxChannelRolePairs();

    expect(rolePermissionFlags).toEqual(inboxChannelRoles);
  });

  it('creates a channel under a trimmed name, after General', async () => {
    const channelId = await createChannel();

    const [channel]: { name: string }[] = await global.testDataSource.query(
      `SELECT name FROM core."inboxChannel" WHERE id = $1`,
      [channelId],
    );

    expect(channel.name.startsWith('Channel ')).toBe(true);
    expect(channel.name.endsWith(' ')).toBe(false);

    const channels = await listChannels(APPLE_JONY_MEMBER_ACCESS_TOKEN);

    const createdChannel = channels[channels.length - 1];

    expect(channels[0]).toMatchObject({ name: 'General', isCustom: false });
    expect(createdChannel).toMatchObject({
      id: channelId,
      isCustom: true,
      isAccessible: true,
    });
    expect(createdChannel.applicationId).not.toBe(channels[0].applicationId);
  });

  it('refuses a channel without a name, or with the name of another one', async () => {
    const response = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: { input: { name: '   ' } },
    });

    expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');

    const duplicateResponse = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: { input: { name: 'General' } },
    });

    expect(duplicateResponse.body.errors[0].extensions.code).toBe(
      'METADATA_VALIDATION_FAILED',
    );
  });

  it('leaves setting channels up to who manages AI settings', async () => {
    const channelId = await createChannel();

    const createResponse = await makeMetadataApiRequest(
      { query: CREATE_CHANNEL, variables: { input: { name: 'By a member' } } },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    const updateResponse = await updateChannel(
      channelId,
      { name: 'Renamed by a member' },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    const deleteResponse = await makeMetadataApiRequest(
      { query: DELETE_CHANNEL, variables: { channelId } },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    const rolesResponse = await makeMetadataApiRequest(
      { query: CHANNEL_ROLES },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    for (const response of [
      createResponse,
      updateResponse,
      deleteResponse,
      rolesResponse,
    ]) {
      expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN');
    }
  });

  it('keeps General and its chats, as the standard sync would bring it back', async () => {
    const [general] = await listChannels();

    expect(general).toMatchObject({ name: 'General' });

    const destinationChannelId = await createChannel();
    const threadId = await createThreadInChannel(general.id);

    const response = await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId: general.id, destinationChannelId },
    });

    expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN');
    expect((await readChannelState(threadId)).channelId).toBe(general.id);
  });

  it('lets the roles with access to all channels read and reply in its chats', async () => {
    const channelId = await createChannel();

    await waitForChatAccessRuleSync();

    const threadId = await createThreadInChannel(channelId);

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(
      (
        await findChannelThreadIds(
          channelId,
          {},
          APPLE_JONY_MEMBER_ACCESS_TOKEN,
        )
      ).threadIds,
    ).toEqual([threadId]);

    assertGraphQLSuccessfulResponse(
      await runInboxAction(
        'SUBSCRIBE',
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );
  });

  it('keeps a channel open to roles, and its chats, to who holds them', async () => {
    const { id: adminRoleId } = await findOneRoleByLabel({ label: 'Admin' });
    const memberRoleId = await closeMemberAllChannelsAccess();
    const channelId = await createChannel({ roleIds: [adminRoleId] });
    const threadId = await createThreadInChannel(channelId);

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
    expect(
      (await listChannels(APPLE_JONY_MEMBER_ACCESS_TOKEN)).map(({ id }) => id),
    ).not.toContain(channelId);

    for (const response of [
      await makeMetadataApiRequest(
        { query: CHANNEL_THREAD_IDS, variables: { channelId } },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
      await makeMetadataApiRequest(
        { query: CREATE_THREAD, variables: { channelId } },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    ]) {
      expect(response.body.errors[0].extensions.code).toBe('NOT_FOUND');
    }

    const openResponse = await updateChannel(channelId, {
      roleIds: [adminRoleId, memberRoleId],
    });

    assertGraphQLSuccessfulResponse(openResponse);
    expect(
      [...openResponse.body.data.updateAgentChatChannel.roleIds].sort(),
    ).toEqual([adminRoleId, memberRoleId].sort());
    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );
    expect(
      (await getChannelSummaries(APPLE_JONY_MEMBER_ACCESS_TOKEN)).find(
        (summary) => summary.channelId === channelId,
      ),
    ).toEqual({
      channelId,
      openCount: 1,
      assignedToMeCount: 0,
      snoozedCount: 0,
      doneCount: 0,
    });

    assertGraphQLSuccessfulResponse(
      await updateChannel(channelId, { roleIds: [adminRoleId] }),
    );

    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
    expect(
      (await getChannelSummaries(APPLE_JONY_MEMBER_ACCESS_TOKEN)).map(
        (summary) => summary.channelId,
      ),
    ).not.toContain(channelId);
  });

  it('opens every channel to a role given access to all channels, and back', async () => {
    const memberRoleId = await closeMemberAllChannelsAccess();
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    await expectEventually(async () =>
      expect(
        await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).not.toContain(threadId),
    );

    await setRoleAllChannelsAccess(memberRoleId, true);

    await expectEventually(async () =>
      expect(
        await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).toContain(threadId),
    );
    expect(
      (await listChannels(APPLE_JONY_MEMBER_ACCESS_TOKEN)).find(
        ({ id }) => id === channelId,
      ),
    ).toMatchObject({ isAccessible: true });

    await setRoleAllChannelsAccess(memberRoleId, false);

    await expectEventually(async () =>
      expect(
        await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).not.toContain(threadId),
    );
  });

  it.each(['other', 'private'] as const)(
    "drops a destroyed chat's channel access when its id comes back in the %s scope",
    async (destination) => {
      const memberRoleId = await closeMemberAllChannelsAccess();
      const channelId = await createChannel({ roleIds: [memberRoleId] });
      const recreatedChannelId =
        destination === 'other' ? await createChannel() : undefined;

      await waitForChatAccessRuleSync();

      const threadId = await createThreadInChannel(channelId);

      expect(
        await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).toContain(threadId);

      createdThreadIds.splice(createdThreadIds.indexOf(threadId), 1);
      await destroyInboxThread({ threadId });

      await getAppProviderByClassName<InboxThreadService>(
        'InboxThreadService',
      ).createThreadIfMissing({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspaceMemberId: JANE,
        threadId,
        channelId: recreatedChannelId,
        callerAuthContext: await resolveWorkspaceMemberAuthContext({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspaceMemberId: JANE,
        }),
      });
      createdThreadIds.push(threadId);

      expect((await readChannelState(threadId)).channelId).toBe(
        recreatedChannelId ?? null,
      );
      expect(
        await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).not.toContain(threadId);
    },
  );

  it('refuses a role from outside the workspace', async () => {
    const response = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: {
        input: {
          name: 'Channel with an unknown role',
          roleIds: [randomUUID()],
        },
      },
    });

    expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it('keeps chats a member only reads in a channel out of their own inbox', async () => {
    const channelId = await createChannel();
    const jonyOpenThreadCount = await getOpenThreadCount(
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    const threadId = await createThreadInChannel(channelId);

    assertGraphQLSuccessfulResponse(
      await runInboxAction('READ', threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    );

    expect(await readMemberCopy(threadId, JONY)).toMatchObject({
      isSubscribed: false,
    });
    expect(await getOpenThreadCount(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(
      jonyOpenThreadCount,
    );

    // Filing it follows it, so new activity brings it back to his inbox
    assertGraphQLSuccessfulResponse(
      await runInboxAction('ARCHIVE', threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    );

    expect(await readMemberCopy(threadId, JONY)).toMatchObject({
      isSubscribed: true,
    });

    assertGraphQLSuccessfulResponse(
      await runInboxAction(
        'MOVE_TO_INBOX',
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );

    expect(await getOpenThreadCount(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(
      jonyOpenThreadCount + 1,
    );
    // The creator follows the chat they started
    expect(await readMemberCopy(threadId, JANE)).toMatchObject({
      isSubscribed: true,
      archivedAt: null,
    });
  });

  it('files a chat for the channel, and for whoever files it if they follow it', async () => {
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    assertGraphQLSuccessfulResponse(
      await runThreadMutation(
        'markAgentChatThreadAsDoneInChannel',
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );

    expect(
      (await findChannelThreadIds(channelId, { status: 'DONE' })).threadIds,
    ).toEqual([threadId]);
    expect(
      (await findChannelThreadIds(channelId, { status: 'OPEN' })).threadIds,
    ).toEqual([]);
    // Jane follows it but did not file it, so it stays open for her
    expect((await readMemberCopy(threadId, JANE))?.archivedAt).toBeNull();
    // Jony did not follow it, so filing it for the channel leaves him out
    expect(
      (await readMemberCopy(threadId, JONY))?.archivedAt ?? null,
    ).toBeNull();

    assertGraphQLSuccessfulResponse(
      await runThreadMutation('reopenAgentChatThreadInChannel', threadId),
    );
    assertGraphQLSuccessfulResponse(
      await runThreadMutation('markAgentChatThreadAsDoneInChannel', threadId),
    );

    expect(await readMemberCopy(threadId, JANE)).toMatchObject({
      archivedAt: expect.anything(),
    });

    await simulateNewMessageActivity(threadId);

    expect(
      (await findChannelThreadIds(channelId, { status: 'OPEN' })).threadIds,
    ).toEqual([threadId]);
  });

  it('updates all channel copies and only the personal copies the caller follows', async () => {
    const channelId = await createChannel();
    const followedThreadId = await createThreadInChannel(channelId);
    const unfollowedThreadId = await createThreadInChannel(channelId);
    const threadIds = [followedThreadId, unfollowedThreadId];

    assertGraphQLSuccessfulResponse(
      await runInboxAction(
        'SUBSCRIBE',
        followedThreadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );
    assertGraphQLSuccessfulResponse(
      await runChannelInboxAction({
        action: 'ARCHIVE',
        threadIds,
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      }),
    );

    expect(
      (await findChannelThreadIds(channelId, { status: 'DONE' })).threadIds,
    ).toEqual(expect.arrayContaining(threadIds));
    expect(await readMemberCopy(followedThreadId, JONY)).toMatchObject({
      archivedAt: expect.anything(),
    });
    expect(
      (await readMemberCopy(unfollowedThreadId, JONY))?.archivedAt ?? null,
    ).toBeNull();

    for (const action of ['READ', 'SNOOZE'] as const) {
      const response = await runChannelInboxAction({ action, threadIds });

      expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    }
  });

  it('refuses channel triage on a chat outside any channel', async () => {
    const threadId = await createThreadInChannel(null);
    const response = await runThreadMutation(
      'markAgentChatThreadAsDoneInChannel',
      threadId,
    );

    expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it("files the channel's copy when the assignee files their own", async () => {
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: ASSIGN,
        variables: { threadId, assigneeWorkspaceMemberId: JONY },
      }),
    );

    expect(
      (await findChannelThreadIds(channelId, { assignment: 'UNASSIGNED' }))
        .threadIds,
    ).toEqual([]);
    expect(
      (
        await findChannelThreadIds(
          channelId,
          { assignment: 'ASSIGNED_TO_ME' },
          APPLE_JONY_MEMBER_ACCESS_TOKEN,
        )
      ).threadIds,
    ).toEqual([threadId]);

    assertGraphQLSuccessfulResponse(
      await runInboxAction('ARCHIVE', threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    );

    expect((await readChannelState(threadId)).channelArchivedAt).not.toBeNull();

    assertGraphQLSuccessfulResponse(
      await runInboxAction(
        'SNOOZE',
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
        buildFutureSnoozedUntil(),
      ),
    );

    expect(
      (await readChannelState(threadId)).channelSnoozedUntil,
    ).not.toBeNull();

    assertGraphQLSuccessfulResponse(
      await runInboxAction(
        'MOVE_TO_INBOX',
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );

    expect(await readChannelState(threadId)).toMatchObject({
      channelArchivedAt: null,
      channelSnoozedUntil: null,
    });
    assertGraphQLSuccessfulResponse(
      await runInboxAction('ARCHIVE', threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    );

    // Anyone else filing their own copy leaves the channel's alone
    assertGraphQLSuccessfulResponse(
      await runThreadMutation(
        'reopenAgentChatThreadInChannel',
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );
    assertGraphQLSuccessfulResponse(await runInboxAction('ARCHIVE', threadId));

    expect((await readChannelState(threadId)).channelArchivedAt).toBeNull();
  });

  it('snoozes a chat for the channel until its snooze ends', async () => {
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    const pastResponse = await makeMetadataApiRequest({
      query: SNOOZE_IN_CHANNEL,
      variables: {
        threadId,
        snoozedUntil: new Date(Date.now() - 60_000).toISOString(),
      },
    });

    expect(pastResponse.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: SNOOZE_IN_CHANNEL,
        variables: { threadId, snoozedUntil: buildFutureSnoozedUntil() },
      }),
    );

    expect(
      (await findChannelThreadIds(channelId, { status: 'SNOOZED' })).threadIds,
    ).toEqual([threadId]);
    // The creator follows it, so their own copy is snoozed too
    expect(await readMemberCopy(threadId, JANE)).toMatchObject({
      snoozedUntil: expect.anything(),
    });

    const snoozedUntil = new Date(Date.now() - 1000);

    await global.testDataSource.query(
      `UPDATE ${SCHEMA}."inboxThread" SET "channelSnoozedUntil" = $2 WHERE id = $1`,
      [threadId, snoozedUntil],
    );

    const triageService = getAppProviderByClassName<InboxThreadTriageService>(
      'InboxThreadTriageService',
    );

    const replacedSnoozedUntil = new Date(Date.now() - 5000).toISOString();

    await triageService.endChannelSnooze({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      threadId,
      snoozedUntil: replacedSnoozedUntil,
    });

    expect((await readChannelState(threadId)).channelArchivedAt).not.toBeNull();

    await triageService.endChannelSnooze({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      threadId,
      snoozedUntil: snoozedUntil.toISOString(),
    });

    const channelState = await readChannelState(threadId);

    expect(channelState.channelArchivedAt).toBeNull();
    expect(channelState.channelSnoozedUntil?.getTime()).toBe(
      snoozedUntil.getTime(),
    );
  });

  it('moves a chat between channels and back out, starting it open', async () => {
    const { id: adminRoleId } = await findOneRoleByLabel({ label: 'Admin' });

    const memberRoleId = await closeMemberAllChannelsAccess();
    const sourceChannelId = await createChannel({ roleIds: [memberRoleId] });
    const destinationChannelId = await createChannel({
      roleIds: [adminRoleId],
    });

    await waitForChatAccessRuleSync();

    const threadId = await createThreadInChannel(sourceChannelId);

    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );

    assertGraphQLSuccessfulResponse(
      await runThreadMutation('markAgentChatThreadAsDoneInChannel', threadId),
    );

    // Jony cannot reach the destination
    const refusedResponse = await makeMetadataApiRequest(
      {
        query: MOVE_THREAD,
        variables: { threadId, channelId: destinationChannelId },
      },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(refusedResponse.body.errors[0].extensions.code).toBe('NOT_FOUND');

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: MOVE_THREAD,
        variables: { threadId, channelId: destinationChannelId },
      }),
    );

    expect(await readChannelState(threadId)).toEqual({
      channelId: destinationChannelId,
      channelArchivedAt: null,
      channelSnoozedUntil: null,
    });
    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);

    assertGraphQLSuccessfulResponse(
      await makeMetadataApiRequest({
        query: MOVE_THREAD,
        variables: { threadId, channelId: null },
      }),
    );

    expect((await readChannelState(threadId)).channelId).toBeNull();
    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
    expect(await listInboxThreadIds()).toContain(threadId);
  });
});
