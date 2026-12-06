import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessagingMessageWebhookSyncService } from 'src/modules/connected-account-sync-webhooks/messaging-message-webhook-sync/services/messaging-message-webhook-sync.service';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import { MessagingMessageListFetchService } from 'src/modules/messaging/message-import-manager/services/messaging-message-list-fetch.service';

const workspaceId = 'workspace-id';
const messageChannelId = 'message-channel-id';

const syncMessageChannel = async (
  messageChannel: Pick<
    MessageChannelEntity,
    'id' | 'throttleFailureCount' | 'syncStageStartedAt' | 'throttleRetryAfter'
  >,
) => {
  const processMessageListFetch = jest.fn();

  const module = await Test.createTestingModule({
    providers: [
      MessagingMessageWebhookSyncService,
      {
        provide: getRepositoryToken(MessageChannelEntity),
        useValue: { findOne: jest.fn().mockResolvedValue(messageChannel) },
      },
      {
        provide: MessageChannelSyncStatusService,
        useValue: {
          markAsMessagesListFetchScheduledIfPending: jest
            .fn()
            .mockResolvedValue([messageChannelId]),
        },
      },
      {
        provide: MessagingMessageListFetchService,
        useValue: { processMessageListFetch },
      },
    ],
  }).compile();

  await module
    .get(MessagingMessageWebhookSyncService)
    .processMessagingMessageWebhookSync({ messageChannelId, workspaceId });

  return { processMessageListFetch, messageChannel };
};

describe('MessagingMessageWebhookSyncService', () => {
  it('should not sync a channel that is backing off after a temporary error', async () => {
    const { processMessageListFetch } = await syncMessageChannel({
      id: messageChannelId,
      throttleFailureCount: 2,
      syncStageStartedAt: new Date(),
      throttleRetryAfter: null,
    });

    expect(processMessageListFetch).not.toHaveBeenCalled();
  });

  it('should not sync a channel before its Retry-After', async () => {
    const { processMessageListFetch } = await syncMessageChannel({
      id: messageChannelId,
      throttleFailureCount: 0,
      syncStageStartedAt: null,
      throttleRetryAfter: new Date(Date.now() + 60_000),
    });

    expect(processMessageListFetch).not.toHaveBeenCalled();
  });

  it('should sync a channel that is not throttled', async () => {
    const { processMessageListFetch, messageChannel } =
      await syncMessageChannel({
        id: messageChannelId,
        throttleFailureCount: 0,
        syncStageStartedAt: null,
        throttleRetryAfter: null,
      });

    expect(processMessageListFetch).toHaveBeenCalledTimes(1);
    expect(processMessageListFetch).toHaveBeenCalledWith(
      messageChannel,
      workspaceId,
    );
  });

  it('should sync a channel whose backoff has expired', async () => {
    const { processMessageListFetch, messageChannel } =
      await syncMessageChannel({
        id: messageChannelId,
        throttleFailureCount: 1,
        syncStageStartedAt: new Date(Date.now() - 10 * 60_000),
        throttleRetryAfter: null,
      });

    expect(processMessageListFetch).toHaveBeenCalledTimes(1);
    expect(processMessageListFetch).toHaveBeenCalledWith(
      messageChannel,
      workspaceId,
    );
  });
});
