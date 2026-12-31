import { Injectable } from '@nestjs/common';

import {
  INBOX_THREAD_TYPING_REPORT_INTERVAL_MS,
  InboxThreadConversationType,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxThreadWatcherBroadcastService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-watcher-broadcast.service';
import { InboxThreadWatcherRegistryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-watcher-registry.service';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { isInboxDirectMessageAddressedWithinPair } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-direct-message-addressed-within-pair.util';
import { EventStreamService } from 'src/engine/subscriptions/event-stream.service';
import { eventStreamIdToChannelId } from 'src/engine/subscriptions/utils/get-channel-id-from-event-stream-id';

const THROTTLE_WINDOW_MS = 60_000;
const MAX_REPORTS_PER_WINDOW =
  (THROTTLE_WINDOW_MS / INBOX_THREAD_TYPING_REPORT_INTERVAL_MS) * 2;
const MAX_WATCHES_PER_WINDOW = 240;

type InboxThreadTypingAction = 'report' | 'watch';

@Injectable()
export class InboxThreadTypingService {
  constructor(
    private readonly throttlerService: ThrottlerService,
    private readonly eventStreamService: EventStreamService,
    private readonly threadService: InboxThreadService,
    private readonly watcherRegistryService: InboxThreadWatcherRegistryService,
    private readonly watcherBroadcastService: InboxThreadWatcherBroadcastService,
  ) {}

  async watch({
    workspaceId,
    userWorkspaceId,
    workspaceMemberId,
    eventStreamId,
    threadIds,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    workspaceMemberId: string;
    eventStreamId: string;
    threadIds: string[];
  }): Promise<void> {
    const isThrottled = await this.isThrottled({
      action: 'watch',
      workspaceId,
      workspaceMemberId,
      maxPerWindow: MAX_WATCHES_PER_WINDOW,
    });

    if (isThrottled) {
      return;
    }

    const eventStreamChannelId = eventStreamIdToChannelId(eventStreamId);
    const streamData = await this.eventStreamService.getStreamData(
      workspaceId,
      eventStreamChannelId,
    );

    if (
      !isDefined(streamData) ||
      !(await this.eventStreamService.isAuthorized({
        streamData,
        authContext: { userWorkspaceId },
      }))
    ) {
      return;
    }

    await this.watcherRegistryService.replaceWatchedThreads({
      workspaceId,
      workspaceMemberId,
      eventStreamChannelId,
      threadIds,
    });
  }

  async report({
    workspaceId,
    workspaceMemberId,
    threadId,
  }: InboxThreadAccessArgs): Promise<void> {
    const isThrottled = await this.isThrottled({
      action: 'report',
      workspaceId,
      workspaceMemberId,
      maxPerWindow: MAX_REPORTS_PER_WINDOW,
    });

    if (isThrottled) {
      return;
    }

    const typingThreadId = threadId.toLowerCase();

    await this.watcherBroadcastService.broadcast({
      workspaceId,
      threadId: typingThreadId,
      excludedWorkspaceMemberId: workspaceMemberId,
      findThread: () =>
        this.findThreadMemberCanSendIn({
          workspaceId,
          workspaceMemberId,
          threadId: typingThreadId,
        }),
      payload: {
        inboxThreadTypingEvents: [
          { threadId: typingThreadId, workspaceMemberId },
        ],
      },
    });
  }

  private async findThreadMemberCanSendIn(threadAccess: InboxThreadAccessArgs) {
    const thread = await this.threadService.findWritableThread(threadAccess);

    if (!isDefined(thread)) {
      return null;
    }

    const isSenderOutsideDirectMessagePair =
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE &&
      !isInboxDirectMessageAddressedWithinPair({
        thread,
        senderWorkspaceMemberId: threadAccess.workspaceMemberId,
        addressedWorkspaceMemberIds: [],
      });

    return isSenderOutsideDirectMessagePair ? null : thread;
  }

  private async isThrottled({
    action,
    workspaceId,
    workspaceMemberId,
    maxPerWindow,
  }: {
    action: InboxThreadTypingAction;
    workspaceId: string;
    workspaceMemberId: string;
    maxPerWindow: number;
  }): Promise<boolean> {
    const admittedCount = await this.throttlerService.tokenBucketConsumeUpTo(
      `inbox-thread-typing-${action}:${workspaceId}:${workspaceMemberId}`,
      1,
      maxPerWindow,
      THROTTLE_WINDOW_MS,
    );

    return admittedCount === 0;
  }
}
