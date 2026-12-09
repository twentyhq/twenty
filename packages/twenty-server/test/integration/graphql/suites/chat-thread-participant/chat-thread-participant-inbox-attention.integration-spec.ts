import {
  readMemberCopy,
  runInboxAction,
  runThreadMutation,
  setUpChatChannelTests,
  simulateNewMessageActivity,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import {
  assignWithoutSideEffects,
  computeCountChange,
  computeTriageCountsChange,
  createThreadAsJony,
  deleteThreadsJaneCannotDestroy,
  findChannelAttention,
  findDirectMessageAttention,
  findInboxAttention,
  findOpenThreadsSummaryCounts,
  markReadByJane,
  mentionJane,
  openDirectMessageWithJony,
  openDirectMessageWithJonyMessage,
  openQuestion,
  sendMessageAsJane,
  sendMessageAsJony,
  storeJanePreferences,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/inbox-attention-test.util';
import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

describe('inboxAttention (integration)', () => {
  const threadIdsJaneCannotDestroy: string[] = [];

  afterEach(async () => {
    await storeJanePreferences({});
    await deleteThreadsJaneCannotDestroy(threadIdsJaneCannotDestroy.splice(0));
  });

  const { createChannel, createThreadInChannel } = setUpChatChannelTests();

  const createFollowedThread = async (channelId: string | null) => {
    const threadId = await createThreadInChannel(channelId);

    await assignWithoutSideEffects({ threadId, assigneeId: JONY });

    return threadId;
  };

  it('should count unread followed threads as gray, in and out of channels', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const channelThreadId = await createFollowedThread(channelId);
    const personalThreadId = await createFollowedThread(null);

    await simulateNewMessageActivity(channelThreadId);
    await simulateNewMessageActivity(personalThreadId);

    const after = await findInboxAttention();

    expect(findChannelAttention(after, channelId)).toEqual({
      channelId,
      count: 1,
      level: 'GRAY',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 2, triage: 2 });
  });

  it('should count an unread thread with a mention as red', async () => {
    const channelId = await createChannel();
    const threadId = await createFollowedThread(channelId);

    await simulateNewMessageActivity(threadId);
    await mentionJane(threadId);

    expect(findChannelAttention(await findInboxAttention(), channelId)).toEqual(
      { channelId, count: 1, level: 'RED' },
    );
  });

  it('should count an unread thread assigned to me as red', async () => {
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    await assignWithoutSideEffects({ threadId, assigneeId: JANE });
    await simulateNewMessageActivity(threadId);

    expect(findChannelAttention(await findInboxAttention(), channelId)).toEqual(
      { channelId, count: 1, level: 'RED' },
    );
  });

  it('should list an unread direct message as red outside triage', async () => {
    const threadId = await openDirectMessageWithJony();

    threadIdsJaneCannotDestroy.push(threadId);
    await markReadByJane(threadId);

    const before = await findInboxAttention();

    await sendMessageAsJony(threadId);

    const after = await findInboxAttention();

    expect(findDirectMessageAttention(after, threadId)).toEqual({
      threadId,
      count: 1,
      level: 'RED',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 1, triage: 0 });
  });

  it('should count the messages of a direct message sent since my last reply', async () => {
    const threadId = await openDirectMessageWithJony();

    threadIdsJaneCannotDestroy.push(threadId);
    await sendMessageAsJony(threadId);
    await sendMessageAsJony(threadId);

    expect(
      findDirectMessageAttention(await findInboxAttention(), threadId)?.count,
    ).toBe(2);

    await sendMessageAsJane(threadId);
    await sendMessageAsJony(threadId);

    expect(
      findDirectMessageAttention(await findInboxAttention(), threadId)?.count,
    ).toBe(1);
  });

  it('should count only the messages after my last reply on a direct message marked unread', async () => {
    const threadId = await openDirectMessageWithJony();

    threadIdsJaneCannotDestroy.push(threadId);
    await sendMessageAsJony(threadId);
    await sendMessageAsJony(threadId);
    await sendMessageAsJane(threadId);
    await sendMessageAsJony(threadId);
    await markReadByJane(threadId);
    assertGraphQLSuccessfulResponse(await runInboxAction('UNREAD', threadId));

    expect(
      findDirectMessageAttention(await findInboxAttention(), threadId),
    ).toEqual({ threadId, count: 1, level: 'RED' });
  });

  it('should keep a read question on my chat red and counted', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const threadId = await createThreadInChannel(channelId);

    await simulateNewMessageActivity(threadId);
    await openQuestion(threadId);
    await markReadByJane(threadId);

    const after = await findInboxAttention();

    expect(findChannelAttention(after, channelId)).toEqual({
      channelId,
      count: 1,
      level: 'RED',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 1, triage: 1 });
  });

  it('should ignore a read question on a chat that is not mine', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const threadId = await createFollowedThread(channelId);

    await simulateNewMessageActivity(threadId);
    await openQuestion(threadId);
    await markReadByJane(threadId);

    const after = await findInboxAttention();

    expect(findChannelAttention(after, channelId)).toEqual({
      channelId,
      count: 0,
      level: 'NONE',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 0, triage: 0 });
  });

  it('should leave a thread filed Done in its channel out of the channel entry only', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const doneThreadId = await createFollowedThread(channelId);
    const openThreadId = await createFollowedThread(channelId);

    await simulateNewMessageActivity(doneThreadId);
    await simulateNewMessageActivity(openThreadId);
    assertGraphQLSuccessfulResponse(
      await runThreadMutation(
        'markAgentChatThreadAsDoneInChannel',
        doneThreadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      ),
    );

    const after = await findInboxAttention();

    expect(findChannelAttention(after, channelId)).toEqual({
      channelId,
      count: 1,
      level: 'GRAY',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 2, triage: 2 });
  });

  it('should ignore a thread in a channel I never opened, even with an open question', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const threadId = await createThreadAsJony(channelId);

    threadIdsJaneCannotDestroy.push(threadId);
    await simulateNewMessageActivity(threadId);
    await openQuestion(threadId);

    const after = await findInboxAttention();

    expect(await readMemberCopy(threadId, JANE)).toBeNull();
    expect(findChannelAttention(after, channelId)).toEqual({
      channelId,
      count: 0,
      level: 'NONE',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 0, triage: 0 });
  });

  it('should bring back a thread I filed Done once new activity arrives', async () => {
    const channelId = await createChannel();
    const threadId = await createFollowedThread(channelId);

    await simulateNewMessageActivity(threadId);
    assertGraphQLSuccessfulResponse(await runInboxAction('ARCHIVE', threadId));

    expect(findChannelAttention(await findInboxAttention(), channelId)).toEqual(
      { channelId, count: 0, level: 'NONE' },
    );

    await simulateNewMessageActivity(threadId);

    expect(findChannelAttention(await findInboxAttention(), channelId)).toEqual(
      { channelId, count: 1, level: 'GRAY' },
    );
  });

  it('should apply a member preference that grays a key', async () => {
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    await assignWithoutSideEffects({ threadId, assigneeId: JANE });
    await simulateNewMessageActivity(threadId);
    await storeJanePreferences({ member: { ASSIGNED: { badge: 'GRAY' } } });

    expect(findChannelAttention(await findInboxAttention(), channelId)).toEqual(
      { channelId, count: 1, level: 'GRAY' },
    );
  });

  it('should count the personal views like the open threads summary', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const assignedToMeThreadId = await createThreadInChannel(channelId);
    const mentionedThreadId = await createFollowedThread(channelId);
    const questionThreadId = await createThreadInChannel(null);
    const doneThreadId = await createFollowedThread(channelId);

    await assignWithoutSideEffects({
      threadId: assignedToMeThreadId,
      assigneeId: JANE,
    });
    await assignWithoutSideEffects({
      threadId: questionThreadId,
      assigneeId: null,
    });
    await mentionJane(mentionedThreadId);
    await openQuestion(questionThreadId);
    threadIdsJaneCannotDestroy.push(await openDirectMessageWithJonyMessage());
    assertGraphQLSuccessfulResponse(
      await runInboxAction('ARCHIVE', doneThreadId),
    );

    const after = await findInboxAttention();

    expect(computeTriageCountsChange(before, after)).toEqual({
      openCount: 3,
      needsInputCount: 1,
      mentionedCount: 1,
      assignedToMeCount: 1,
      assignedCount: 2,
      unassignedCount: 1,
    });
    expect(after.triageCounts).toEqual(await findOpenThreadsSummaryCounts());
  });

  it('should count a read thread without a question in the views only', async () => {
    const channelId = await createChannel();
    const before = await findInboxAttention();
    const threadId = await createThreadInChannel(channelId);

    await assignWithoutSideEffects({ threadId, assigneeId: JANE });
    await simulateNewMessageActivity(threadId);
    await markReadByJane(threadId);

    const after = await findInboxAttention();

    expect(findChannelAttention(after, channelId)).toEqual({
      channelId,
      count: 0,
      level: 'NONE',
    });
    expect(computeCountChange(before, after)).toEqual({ total: 0, triage: 0 });
    expect(computeTriageCountsChange(before, after)).toEqual({
      openCount: 1,
      needsInputCount: 0,
      mentionedCount: 0,
      assignedToMeCount: 1,
      assignedCount: 1,
      unassignedCount: 0,
    });
  });
});
