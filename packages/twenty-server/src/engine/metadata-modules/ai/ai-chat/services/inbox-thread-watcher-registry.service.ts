import { Injectable } from '@nestjs/common';

import { INBOX_THREAD_TYPING_WATCH_REFRESH_INTERVAL_MS } from 'twenty-shared/ai';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { PRUNE_INBOX_THREAD_WATCHERS_SCRIPT } from 'src/engine/metadata-modules/ai/ai-chat/constants/prune-inbox-thread-watchers-script.constant';
import { type InboxThreadWatcher } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-watcher.type';

const WATCHED_THREADS_TTL_MS =
  INBOX_THREAD_TYPING_WATCH_REFRESH_INTERVAL_MS * 2.5;
const THREAD_WATCHERS_TTL_MS = 30 * 60 * 1_000;
const THREAD_WATCHERS_REFRESH_INTERVAL_MS = 10 * 60 * 1_000;

type WatchedThreads = {
  threadIds: string[];
  indexedAt: number;
};

const getWatchedThreadsKey = ({
  workspaceId,
  eventStreamChannelId,
}: {
  workspaceId: string;
  eventStreamChannelId: string;
}) => `watched-threads:${workspaceId}:${eventStreamChannelId}`;

const getThreadWatchersKey = ({
  workspaceId,
  threadId,
}: {
  workspaceId: string;
  threadId: string;
}) => `thread-watchers:${workspaceId}:${threadId.toLowerCase()}`;

const serializeWatcher = ({
  workspaceMemberId,
  eventStreamChannelId,
}: InboxThreadWatcher) => `${workspaceMemberId}:${eventStreamChannelId}`;

const parseWatcher = (serializedWatcher: string): InboxThreadWatcher => {
  const [workspaceMemberId, eventStreamChannelId] =
    serializedWatcher.split(':');

  return { workspaceMemberId, eventStreamChannelId };
};

@Injectable()
export class InboxThreadWatcherRegistryService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.EngineInboxThreadWatcher)
    private readonly cacheStorageService: CacheStorageService,
  ) {}

  async replaceWatchedThreads({
    workspaceId,
    workspaceMemberId,
    eventStreamChannelId,
    threadIds,
  }: InboxThreadWatcher & {
    workspaceId: string;
    threadIds: string[];
  }): Promise<void> {
    const watchedThreadsKey = getWatchedThreadsKey({
      workspaceId,
      eventStreamChannelId,
    });
    const previousWatchedThreads =
      await this.cacheStorageService.get<WatchedThreads>(watchedThreadsKey);
    const previousThreadIds = previousWatchedThreads?.threadIds ?? [];
    const nextThreadIds = [
      ...new Set(threadIds.map((threadId) => threadId.toLowerCase())),
    ];
    const now = Date.now();
    const lastIndexedAt = previousWatchedThreads?.indexedAt ?? 0;
    const shouldIndexEveryThread =
      now - lastIndexedAt >= THREAD_WATCHERS_REFRESH_INTERVAL_MS;
    const threadIdsToIndex = shouldIndexEveryThread
      ? nextThreadIds
      : nextThreadIds.filter(
          (threadId) => !previousThreadIds.includes(threadId),
        );
    const threadIdsToUnindex = previousThreadIds.filter(
      (threadId) => !nextThreadIds.includes(threadId),
    );
    const serializedWatcher = serializeWatcher({
      workspaceMemberId,
      eventStreamChannelId,
    });

    if (isNonEmptyArray(nextThreadIds)) {
      await this.cacheStorageService.set<WatchedThreads>(
        watchedThreadsKey,
        {
          threadIds: nextThreadIds,
          indexedAt: shouldIndexEveryThread ? now : lastIndexedAt,
        },
        WATCHED_THREADS_TTL_MS,
      );
    } else {
      await this.cacheStorageService.del(watchedThreadsKey);
    }

    await Promise.all([
      ...threadIdsToUnindex.map((threadId) =>
        this.cacheStorageService.setRemove(
          getThreadWatchersKey({ workspaceId, threadId }),
          [serializedWatcher],
        ),
      ),
      ...threadIdsToIndex.map((threadId) =>
        this.cacheStorageService.setAdd(
          getThreadWatchersKey({ workspaceId, threadId }),
          [serializedWatcher],
          THREAD_WATCHERS_TTL_MS,
        ),
      ),
    ]);
  }

  async findWatchers({
    workspaceId,
    threadId,
  }: {
    workspaceId: string;
    threadId: string;
  }): Promise<InboxThreadWatcher[]> {
    const threadWatchersKey = getThreadWatchersKey({ workspaceId, threadId });
    const serializedWatchers =
      await this.cacheStorageService.setMembers(threadWatchersKey);

    if (!isNonEmptyArray(serializedWatchers)) {
      return [];
    }

    const liveSerializedWatchers = await this.cacheStorageService.runScript<
      string[]
    >({
      script: PRUNE_INBOX_THREAD_WATCHERS_SCRIPT,
      keys: [
        threadWatchersKey,
        ...serializedWatchers.map((serializedWatcher) =>
          getWatchedThreadsKey({
            workspaceId,
            eventStreamChannelId:
              parseWatcher(serializedWatcher).eventStreamChannelId,
          }),
        ),
      ],
      args: [threadId.toLowerCase(), ...serializedWatchers],
    });

    return liveSerializedWatchers.map(parseWatcher);
  }
}
