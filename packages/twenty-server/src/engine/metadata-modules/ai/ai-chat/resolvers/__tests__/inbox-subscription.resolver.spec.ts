import { type AgentStreamEvent } from 'twenty-shared/ai';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { InboxSubscriptionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-subscription.resolver';
import { INBOX_KEEPALIVE_INTERVAL_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-keepalive-interval-ms.constant';

const WORKSPACE_ID = 'workspace';
const THREAD_ID = 'thread';
const VIEWER_ID = 'viewer';
const WORKSPACE = {
  id: WORKSPACE_ID,
  workspaceCustomApplicationId: 'workspace-custom-application-id',
};
const APPLICATION = {
  id: 'application',
  universalIdentifier: 'application-universal-identifier',
  sourceType: ApplicationRegistrationSourceType.NPM,
};

type InboxEventPayload = {
  onAgentChatEvent: {
    threadId: string | null;
    event: AgentStreamEvent;
  };
};

const payload: InboxEventPayload = {
  onAgentChatEvent: {
    threadId: THREAD_ID,
    event: {
      type: 'stream-chunk',
      chunk: { type: 'text-delta', delta: 'private content' },
    },
  },
};
const toChunkPayload = (chunk: Record<string, unknown>): InboxEventPayload => ({
  onAgentChatEvent: {
    threadId: THREAD_ID,
    event: { type: 'stream-chunk', chunk, seq: 1 },
  },
});
const VIEWER_USER_WORKSPACE_ID = 'viewer-user-workspace-id';
const denied = () =>
  new AiException('Thread not found', AiExceptionCode.THREAD_NOT_FOUND);
const buildResolver = () => {
  let resolvePending: (
    result: IteratorResult<InboxEventPayload>,
  ) => void = () => {};
  const iterator: AsyncIterableIterator<InboxEventPayload> = {
    next: jest.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        }),
    ),
    return: jest.fn().mockImplementation(async () => {
      resolvePending({ done: true, value: undefined });
      return { done: true, value: undefined };
    }),
    [Symbol.asyncIterator]() {
      return this;
    },
  };
  const conversationAccessService = {
    resolveReadableChannelOrThrow: jest
      .fn()
      .mockResolvedValue({ kind: 'thread', channelId: THREAD_ID }),
    createLiveEventFilter: jest
      .fn()
      .mockReturnValue(async (event: AgentStreamEvent) => event),
  };
  const subscriptionService = {
    subscribeToInbox: jest.fn().mockResolvedValue(iterator),
    publishToAgentChat: jest.fn(),
  };
  const subscriberMembershipService = {
    hasEnded: jest.fn().mockResolvedValue(false),
  };
  const resolver = new InboxSubscriptionResolver(
    subscriptionService as never,
    {} as never,
    conversationAccessService as never,
    subscriberMembershipService as never,
    { findOne: jest.fn().mockResolvedValue(null) } as never,
  );
  return {
    resolver,
    conversationAccessService,
    subscriptionService,
    subscriberMembershipService,
    iterator,
    deliver: (value = payload) => resolvePending({ done: false, value }),
  };
};

describe('Shared conversation subscriptions', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('refuses unauthorized subscriptions before opening a transport', async () => {
    const { resolver, conversationAccessService, subscriptionService } =
      buildResolver();
    conversationAccessService.resolveReadableChannelOrThrow.mockRejectedValue(
      denied(),
    );
    await expect(
      resolver.onAgentChatEvent(
        { threadId: THREAD_ID },
        WORKSPACE,
        undefined,
        VIEWER_ID,
        VIEWER_USER_WORKSPACE_ID,
      ),
    ).rejects.toMatchObject({ extensions: { code: 'NOT_FOUND' } });
    expect(subscriptionService.subscribeToInbox).not.toHaveBeenCalled();
  });

  it('closes once the membership of the viewer has ended, even when the conversation stays readable', async () => {
    const { resolver, subscriberMembershipService } = buildResolver();
    const subscription = await resolver.onAgentChatEvent(
      { threadId: THREAD_ID },
      WORKSPACE,
      undefined,
      VIEWER_ID,
      VIEWER_USER_WORKSPACE_ID,
    );
    await subscription.next();
    const pending = subscription.next();
    subscriberMembershipService.hasEnded.mockResolvedValue(true);

    await jest.advanceTimersByTimeAsync(INBOX_KEEPALIVE_INTERVAL_MS);

    await expect(pending).resolves.toEqual({ done: true, value: undefined });
    expect(subscriberMembershipService.hasEnded).toHaveBeenCalledWith(
      VIEWER_USER_WORKSPACE_ID,
    );
  });

  it('delivers events to authorized viewers and closes cleanly on disconnect', async () => {
    const context = buildResolver();
    const subscription = await context.resolver.onAgentChatEvent(
      { threadId: THREAD_ID },
      WORKSPACE,
      undefined,
      VIEWER_ID,
      VIEWER_USER_WORKSPACE_ID,
    );
    await subscription.next();
    const pending = subscription.next();
    context.deliver();
    await expect(pending).resolves.toEqual({ done: false, value: payload });
    expect(
      context.conversationAccessService.resolveReadableChannelOrThrow,
    ).toHaveBeenLastCalledWith({
      workspace: WORKSPACE,
      callerApplication: undefined,
      workspaceMemberId: VIEWER_ID,
      source: { threadId: THREAD_ID },
    });
    await subscription.return?.();
    expect(context.iterator.return).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('follows the thread an application names by its agent and key', async () => {
    const context = buildResolver();
    const conversation = {
      agentUniversalIdentifier: 'agent-universal-identifier',
      threadKey: 'deal-42',
    };
    const subscription = await context.resolver.onAgentChatEvent(
      conversation,
      WORKSPACE,
      APPLICATION,
      undefined,
      VIEWER_USER_WORKSPACE_ID,
    );

    await expect(subscription.next()).resolves.toEqual({
      done: false,
      value: {
        onAgentChatEvent: { threadId: THREAD_ID, event: { type: 'keepalive' } },
      },
    });
    expect(
      context.conversationAccessService.resolveReadableChannelOrThrow,
    ).toHaveBeenCalledWith(expect.objectContaining({ source: conversation }));
    expect(context.subscriptionService.subscribeToInbox).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      threadId: THREAD_ID,
    });
    await subscription.return?.();
  });

  it('passes every event through the visibility filter for the viewer', async () => {
    const context = buildResolver();
    const maskedChunk = { type: 'message-metadata', messageMetadata: {} };

    context.conversationAccessService.createLiveEventFilter.mockReturnValue(
      async (event: AgentStreamEvent) =>
        event.type === 'stream-chunk'
          ? { ...event, chunk: maskedChunk }
          : event,
    );

    const subscription = await context.resolver.onAgentChatEvent(
      { threadId: THREAD_ID },
      WORKSPACE,
      undefined,
      VIEWER_ID,
      VIEWER_USER_WORKSPACE_ID,
    );

    await subscription.next();

    const pending = subscription.next();

    context.deliver(
      toChunkPayload({ type: 'reasoning-delta', delta: 'Notes' }),
    );
    await expect(pending).resolves.toEqual({
      done: false,
      value: toChunkPayload(maskedChunk),
    });
    expect(
      context.conversationAccessService.createLiveEventFilter,
    ).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      threadId: THREAD_ID,
      workspaceMemberId: VIEWER_ID,
    });
    await subscription.return?.();
  });

  it('rejects an already pending event when its authorization expires', async () => {
    const context = buildResolver();
    const subscription = await context.resolver.onAgentChatEvent(
      { threadId: THREAD_ID },
      WORKSPACE,
      undefined,
      VIEWER_ID,
      VIEWER_USER_WORKSPACE_ID,
    );
    await subscription.next();
    const pending = subscription.next();
    context.conversationAccessService.resolveReadableChannelOrThrow.mockRejectedValue(
      denied(),
    );
    jest.setSystemTime(Date.now() + INBOX_KEEPALIVE_INTERVAL_MS);
    context.deliver();
    await expect(pending).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });
    expect(context.iterator.return).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('does not query authorization once per token during a burst', async () => {
    const context = buildResolver();
    const subscription = await context.resolver.onAgentChatEvent(
      { threadId: THREAD_ID },
      WORKSPACE,
      undefined,
      VIEWER_ID,
      VIEWER_USER_WORKSPACE_ID,
    );
    await subscription.next();
    for (let index = 0; index < 200; index++) {
      const pending = subscription.next();
      context.deliver();
      await pending;
    }
    expect(
      context.conversationAccessService.resolveReadableChannelOrThrow,
    ).toHaveBeenCalledTimes(1);
    await subscription.return?.();
  });

  it('closes an idle subscription after revocation without waiting for content', async () => {
    const context = buildResolver();
    const subscription = await context.resolver.onAgentChatEvent(
      { threadId: THREAD_ID },
      WORKSPACE,
      undefined,
      VIEWER_ID,
      VIEWER_USER_WORKSPACE_ID,
    );
    await subscription.next();
    const pending = subscription.next();
    const rejection = expect(pending).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });
    context.conversationAccessService.resolveReadableChannelOrThrow.mockRejectedValue(
      denied(),
    );
    await jest.advanceTimersByTimeAsync(INBOX_KEEPALIVE_INTERVAL_MS);
    await rejection;
    expect(
      context.subscriptionService.publishToAgentChat,
    ).not.toHaveBeenCalled();
    expect(context.iterator.return).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('streams a run channel as published, without a thread to filter or name', async () => {
    const context = buildResolver();
    const runChannelId = 'run-channel-id';

    context.conversationAccessService.resolveReadableChannelOrThrow.mockResolvedValue(
      { kind: 'run', channelId: runChannelId },
    );

    const subscription = await context.resolver.onAgentChatEvent(
      { runId: 'run-id' },
      WORKSPACE,
      { id: 'application-id' } as never,
      undefined,
      VIEWER_USER_WORKSPACE_ID,
    );

    await expect(subscription.next()).resolves.toEqual({
      done: false,
      value: {
        onAgentChatEvent: { threadId: null, event: { type: 'keepalive' } },
      },
    });

    const pending = subscription.next();

    context.deliver({
      onAgentChatEvent: {
        threadId: runChannelId,
        event: payload.onAgentChatEvent.event,
      },
    });

    await expect(pending).resolves.toEqual({
      done: false,
      value: {
        onAgentChatEvent: {
          threadId: null,
          event: payload.onAgentChatEvent.event,
        },
      },
    });
    expect(context.subscriptionService.subscribeToInbox).toHaveBeenCalledTimes(
      1,
    );
    expect(context.subscriptionService.subscribeToInbox).toHaveBeenCalledWith({
      workspaceId: WORKSPACE.id,
      threadId: runChannelId,
    });
    expect(
      context.conversationAccessService.createLiveEventFilter,
    ).not.toHaveBeenCalled();

    await subscription.return?.();
  });
});
