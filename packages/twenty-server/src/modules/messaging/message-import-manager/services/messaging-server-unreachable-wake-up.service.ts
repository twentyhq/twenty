import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import { SERVER_UNREACHABLE_AUTH_FAILED_REASON } from 'twenty-shared/constants';
import {
  ConnectedAccountProvider,
  MessageChannelSyncStatus,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { DataSource, Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { PendingWakeUpEntity } from 'src/engine/core-modules/pending-wake-up/entities/pending-wake-up.entity';
import { PendingWakeUpOwnerHandlerRegistryService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-owner-handler-registry.service';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { type PendingWakeUpOwnerHandler } from 'src/engine/core-modules/pending-wake-up/types/pending-wake-up-owner-handler.type';
import { type PendingWakeUpOwnerState } from 'src/engine/core-modules/pending-wake-up/types/pending-wake-up-owner-state.type';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import { MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE } from 'src/modules/messaging/message-import-manager/constants/messaging-server-unreachable-wake-up-owner-type.constant';

const GIVE_UP_DELAY_MS = 7 * 24 * 60 * 60 * 1000;
const RECHECK_DELAY_MS = 24 * 60 * 60 * 1000;
const ATTEMPT_COUNT_TTL_MS = 8 * 24 * 60 * 60 * 1000;
const GIVE_UP_MIN_ATTEMPTS = 50;
const OUTAGE_MIN_CHANNEL_COUNT = 20;
const OUTAGE_UNREACHABLE_RATIO = 0.5;
const WAKE_UP_KEY = 'server-unreachable';

@Injectable()
export class MessagingServerUnreachableWakeUpService
  implements PendingWakeUpOwnerHandler<null>, OnModuleInit
{
  constructor(
    private readonly pendingWakeUpOwnerHandlerRegistryService: PendingWakeUpOwnerHandlerRegistryService,
    private readonly pendingWakeUpService: PendingWakeUpService,
    @InjectCacheStorage(CacheStorageNamespace.ModuleMessaging)
    private readonly cacheStorage: CacheStorageService,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly messageChannelSyncStatusService: MessageChannelSyncStatusService,
  ) {}

  onModuleInit(): void {
    this.pendingWakeUpOwnerHandlerRegistryService.register(
      MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
      this,
    );
  }

  async recordUnreachableAttempt({
    workspaceId,
    messageChannelId,
  }: {
    workspaceId: string;
    messageChannelId: string;
  }): Promise<void> {
    const attemptCountCacheKey = `server-unreachable-attempts:${workspaceId}:${messageChannelId}`;

    const attemptCount = await this.cacheStorage.incrBy(
      attemptCountCacheKey,
      1,
    );

    await this.cacheStorage.expire(attemptCountCacheKey, ATTEMPT_COUNT_TTL_MS);

    if (attemptCount !== 1) {
      return;
    }

    await this.pendingWakeUpService.arm({
      workspaceId,
      owner: {
        type: MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
        id: messageChannelId,
        key: WAKE_UP_KEY,
      },
      condition: {
        type: 'TIME',
        resumeAt: new Date(Date.now() + GIVE_UP_DELAY_MS).toISOString(),
      },
    });
  }

  async getOwnerState(): Promise<PendingWakeUpOwnerState<null>> {
    return { status: 'WAITING', owner: null };
  }

  async getReadPermissions() {
    return null;
  }

  async resolve({ wakeUp }: { wakeUp: PendingWakeUpEntity }): Promise<void> {
    const { workspaceId, ownerId: messageChannelId } = wakeUp;
    const attemptCountCacheKey = `server-unreachable-attempts:${workspaceId}:${messageChannelId}`;

    const attemptCount =
      await this.cacheStorage.get<number>(attemptCountCacheKey);

    const messageChannel = await this.messageChannelRepository.findOne({
      select: { id: true, isSyncEnabled: true },
      where: { id: messageChannelId, workspaceId },
    });

    if (
      !isDefined(attemptCount) ||
      !isDefined(messageChannel) ||
      !messageChannel.isSyncEnabled
    ) {
      await this.pendingWakeUpService.claim({
        workspaceId,
        wakeUpId: wakeUp.id,
      });

      return;
    }

    if (
      Number(attemptCount) < GIVE_UP_MIN_ATTEMPTS ||
      (await this.isServerOutageWidespread())
    ) {
      await this.pendingWakeUpService.rearm({
        wakeUp,
        resumeAt: new Date(Date.now() + RECHECK_DELAY_MS),
      });

      return;
    }

    const claimedWakeUp = await this.pendingWakeUpService.claim({
      workspaceId,
      wakeUpId: wakeUp.id,
    });

    if (!isDefined(claimedWakeUp)) {
      return;
    }

    await this.messageChannelSyncStatusService.markAsFailed({
      messageChannelIds: [messageChannelId],
      workspaceId,
      syncStatus: MessageChannelSyncStatus.FAILED_INSUFFICIENT_PERMISSIONS,
      authFailedReason: SERVER_UNREACHABLE_AUTH_FAILED_REASON,
    });

    await this.cacheStorage.del(attemptCountCacheKey);
  }

  private async isServerOutageWidespread(): Promise<boolean> {
    const [unreachableChannelCount, channelCount] = await Promise.all([
      this.coreDataSource
        .query(
          `SELECT count(*) FROM "core"."pendingWakeUp" WHERE "ownerType" = $1`,
          [MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE],
        )
        .then(([{ count }]: { count: string }[]) => Number(count)),
      this.messageChannelRepository.count({
        where: {
          isSyncEnabled: true,
          connectedAccount: {
            provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
          },
        },
      }),
    ]);

    return (
      channelCount >= OUTAGE_MIN_CHANNEL_COUNT &&
      unreachableChannelCount / channelCount >= OUTAGE_UNREACHABLE_RATIO
    );
  }
}
