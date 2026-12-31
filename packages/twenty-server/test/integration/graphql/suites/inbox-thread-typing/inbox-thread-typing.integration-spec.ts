import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { createClient } from 'graphql-sse';
import { createChatParticipationTestContext } from 'test/integration/ai/utils/create-chat-participation-test-context.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined } from 'twenty-shared/utils';

import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-watcher-max-member-count.constant';
import { type InboxThreadWatcherRegistryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-watcher-registry.service';
import { type InboxThreadTypingEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-typing-event.type';
import { type SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { type EventStreamPayload } from 'src/engine/subscriptions/types/event-stream-payload.type';
import { eventStreamIdToChannelId } from 'src/engine/subscriptions/utils/get-channel-id-from-event-stream-id';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const TYPING_EVENT_SUBSCRIPTION = `
  subscription OnEventSubscription($eventStreamId: String!) {
    onEventSubscription(eventStreamId: $eventStreamId) {
      inboxThreadTypingEvents {
        threadId
        workspaceMemberId
      }
    }
  }
`;

const reportTypingAsJane = (threadId: string) =>
  makeMetadataApiRequest({
    query: gql`
      mutation ReportInboxThreadTyping($threadId: UUID!) {
        reportInboxThreadTyping(threadId: $threadId)
      }
    `,
    variables: { threadId },
  });

const watchTypingAsJony = ({
  eventStreamId,
  threadIds,
}: {
  eventStreamId: string;
  threadIds: string[];
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation WatchInboxThreadTyping($input: WatchInboxThreadTypingInput!) {
          watchInboxThreadTyping(input: $input)
        }
      `,
      variables: { input: { eventStreamId, threadIds } },
    },
    APPLE_JONY_MEMBER_ACCESS_TOKEN,
  );

describe('inbox thread typing (integration)', () => {
  let context: Awaited<ReturnType<typeof createChatParticipationTestContext>>;
  let watcherRegistryService: InboxThreadWatcherRegistryService;
  let publishToEventStream: jest.SpyInstance;

  const jonyClient = createClient({
    url: `http://localhost:${APP_PORT}/metadata`,
    headers: { Authorization: `Bearer ${APPLE_JONY_MEMBER_ACCESS_TOKEN}` },
    retryAttempts: 0,
  });

  const findTypingPublishedChannelIds = () =>
    publishToEventStream.mock.calls
      .map(
        ([publication]: [
          { eventStreamChannelId: string; payload: EventStreamPayload },
        ]) => publication,
      )
      .filter(({ payload }) => isDefined(payload.inboxThreadTypingEvents))
      .map(({ eventStreamChannelId }) => eventStreamChannelId);

  const watchThreadFromSeededTab = ({
    threadId,
    workspaceMemberId,
  }: {
    threadId: string;
    workspaceMemberId: string;
  }) =>
    watcherRegistryService.replaceWatchedThreads({
      workspaceId: context.workspaceId,
      workspaceMemberId,
      eventStreamChannelId: randomUUID(),
      threadIds: [threadId],
    });

  beforeEach(async () => {
    context = await createChatParticipationTestContext();
    watcherRegistryService =
      getAppProviderByClassName<InboxThreadWatcherRegistryService>(
        'InboxThreadWatcherRegistryService',
      );
    publishToEventStream = jest.spyOn(
      getAppProviderByClassName<SubscriptionService>('SubscriptionService'),
      'publishToEventStream',
    );
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await context.cleanup();
  });

  afterAll(() => {
    jonyClient.dispose();
  });

  it('should deliver a typing report to the tab of a reader, not to the sender or to a member without access', async () => {
    const threadId = await context.createThread();
    const eventStreamId = randomUUID();

    await context.addJonyAsParticipant(threadId);

    const events = jonyClient.iterate<{
      onEventSubscription: {
        inboxThreadTypingEvents: InboxThreadTypingEvent[];
      };
    }>({ query: TYPING_EVENT_SUBSCRIPTION, variables: { eventStreamId } });

    await events.next();

    const watchResponse = await watchTypingAsJony({
      eventStreamId,
      threadIds: [threadId],
    });

    expect(watchResponse.body.errors).toBeUndefined();

    await watchThreadFromSeededTab({
      threadId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    });
    await watchThreadFromSeededTab({
      threadId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
    });

    const reportResponse = await reportTypingAsJane(threadId);

    expect(reportResponse.body.errors).toBeUndefined();
    expect(reportResponse.body.data).toEqual({ reportInboxThreadTyping: true });

    let deliveredTypingEvents: InboxThreadTypingEvent[] = [];

    for await (const event of events) {
      expect(event.errors).toBeUndefined();

      deliveredTypingEvents =
        event.data?.onEventSubscription.inboxThreadTypingEvents ?? [];

      if (deliveredTypingEvents.length > 0) {
        break;
      }
    }

    expect(deliveredTypingEvents).toEqual([
      { threadId, workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE },
    ]);
    expect(findTypingPublishedChannelIds()).toEqual([
      eventStreamIdToChannelId(eventStreamId),
    ]);
  });

  it('should deliver nothing once more members than the cap watch the thread', async () => {
    const threadId = await context.createThread();

    await Promise.all(
      Array.from({ length: INBOX_THREAD_WATCHER_MAX_MEMBER_COUNT + 1 }, () =>
        watchThreadFromSeededTab({ threadId, workspaceMemberId: randomUUID() }),
      ),
    );

    const reportResponse = await reportTypingAsJane(threadId);

    expect(reportResponse.body.data).toEqual({ reportInboxThreadTyping: true });
    expect(findTypingPublishedChannelIds()).toEqual([]);
  });

  it('should stop treating a tab as a watcher of a thread it left while its watched list had expired', async () => {
    const leftThreadId = randomUUID();
    const watcher = {
      workspaceId: context.workspaceId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      eventStreamChannelId: randomUUID(),
    };

    await watcherRegistryService.replaceWatchedThreads({
      ...watcher,
      threadIds: [leftThreadId],
    });
    await global.app
      .get<CacheStorageService>(CacheStorageNamespace.EngineInboxThreadWatcher)
      .del(
        `watched-threads:${watcher.workspaceId}:${watcher.eventStreamChannelId}`,
      );
    await watcherRegistryService.replaceWatchedThreads({
      ...watcher,
      threadIds: [randomUUID()],
    });

    expect(
      await watcherRegistryService.findWatchers({
        workspaceId: context.workspaceId,
        threadId: leftThreadId,
      }),
    ).toEqual([]);
  });
});
