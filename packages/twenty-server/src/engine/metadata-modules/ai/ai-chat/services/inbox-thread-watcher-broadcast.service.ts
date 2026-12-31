import { Injectable } from '@nestjs/common';

import { InboxThreadConversationType } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadWatcherRegistryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-watcher-registry.service';
import { selectInboxThreadWatcherRecipients } from 'src/engine/metadata-modules/ai/ai-chat/utils/select-inbox-thread-watcher-recipients.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { type EventStreamPayload } from 'src/engine/subscriptions/types/event-stream-payload.type';

const READ_ACCESS_TTL_MS = 10_000;

type InboxThreadAudienceFields = Pick<
  InboxThreadWorkspaceEntity,
  | 'conversationType'
  | 'directMessageFirstWorkspaceMemberId'
  | 'directMessageSecondWorkspaceMemberId'
>;

type InboxThreadReadAccessArgs = {
  workspaceId: string;
  threadId: string;
  workspaceMemberId: string;
};

const getReadAccessKey = ({
  workspaceId,
  threadId,
  workspaceMemberId,
}: InboxThreadReadAccessArgs) =>
  `read-access:${workspaceId}:${threadId}:${workspaceMemberId}`;

@Injectable()
export class InboxThreadWatcherBroadcastService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.EngineInboxThreadWatcher)
    private readonly cacheStorageService: CacheStorageService,
    private readonly watcherRegistryService: InboxThreadWatcherRegistryService,
    private readonly sharingService: InboxSharingService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  async broadcast({
    workspaceId,
    threadId,
    excludedWorkspaceMemberId,
    findThread,
    payload,
  }: {
    workspaceId: string;
    threadId: string;
    excludedWorkspaceMemberId?: string;
    findThread: () => Promise<InboxThreadAudienceFields | null>;
    payload: Omit<
      EventStreamPayload,
      'objectRecordEventsWithQueryIds' | 'metadataEvents'
    >;
  }): Promise<void> {
    const eventStreamChannelIdsByWorkspaceMemberId =
      selectInboxThreadWatcherRecipients({
        watchers: await this.watcherRegistryService.findWatchers({
          workspaceId,
          threadId,
        }),
        excludedWorkspaceMemberId,
      });

    if (eventStreamChannelIdsByWorkspaceMemberId.size === 0) {
      return;
    }

    const thread = await findThread();

    if (!isDefined(thread)) {
      return;
    }

    const readerWorkspaceMemberIds = await this.findReaderWorkspaceMemberIds({
      workspaceId,
      threadId,
      workspaceMemberIds: [
        ...eventStreamChannelIdsByWorkspaceMemberId.keys(),
      ].filter((workspaceMemberId) =>
        this.isInThreadAudience({ thread, workspaceMemberId }),
      ),
    });

    await Promise.all(
      readerWorkspaceMemberIds
        .flatMap(
          (workspaceMemberId) =>
            eventStreamChannelIdsByWorkspaceMemberId.get(workspaceMemberId) ??
            [],
        )
        .map((eventStreamChannelId) =>
          this.subscriptionService.publishToEventStream<EventStreamPayload>({
            workspaceId,
            eventStreamChannelId,
            payload: {
              objectRecordEventsWithQueryIds: [],
              metadataEvents: [],
              ...payload,
            },
          }),
        ),
    );
  }

  private isInThreadAudience({
    thread,
    workspaceMemberId,
  }: {
    thread: InboxThreadAudienceFields;
    workspaceMemberId: string;
  }): boolean {
    return (
      thread.conversationType !== InboxThreadConversationType.DIRECT_MESSAGE ||
      thread.directMessageFirstWorkspaceMemberId === workspaceMemberId ||
      thread.directMessageSecondWorkspaceMemberId === workspaceMemberId
    );
  }

  private async findReaderWorkspaceMemberIds({
    workspaceId,
    threadId,
    workspaceMemberIds,
  }: {
    workspaceId: string;
    threadId: string;
    workspaceMemberIds: string[];
  }): Promise<string[]> {
    if (!isNonEmptyArray(workspaceMemberIds)) {
      return [];
    }

    const storedReadAccesses = await this.cacheStorageService.mget<boolean>(
      workspaceMemberIds.map((workspaceMemberId) =>
        getReadAccessKey({ workspaceId, threadId, workspaceMemberId }),
      ),
    );
    const readerWorkspaceMemberIds: string[] = [];

    for (const [index, workspaceMemberId] of workspaceMemberIds.entries()) {
      const canRead =
        storedReadAccesses[index] ??
        (await this.checkAndStoreReadAccess({
          workspaceId,
          threadId,
          workspaceMemberId,
        }));

      if (canRead) {
        readerWorkspaceMemberIds.push(workspaceMemberId);
      }
    }

    return readerWorkspaceMemberIds;
  }

  private async checkAndStoreReadAccess(
    readAccessArgs: InboxThreadReadAccessArgs,
  ): Promise<boolean> {
    const canRead = await this.canReadThread(readAccessArgs);

    await this.cacheStorageService.set(
      getReadAccessKey(readAccessArgs),
      canRead,
      READ_ACCESS_TTL_MS,
    );

    return canRead;
  }

  private async canReadThread({
    workspaceId,
    threadId,
    workspaceMemberId,
  }: InboxThreadReadAccessArgs): Promise<boolean> {
    try {
      return isNonEmptyArray(
        await this.sharingService.findReadableThreadIds({
          workspaceId,
          workspaceMemberId,
          threadIds: [threadId],
        }),
      );
    } catch (error) {
      if (
        error instanceof AiException &&
        error.code === AiExceptionCode.THREAD_NOT_FOUND
      ) {
        return false;
      }

      throw error;
    }
  }
}
