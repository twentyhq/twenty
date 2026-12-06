import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import { SERVER_UNREACHABLE_AUTH_FAILED_REASON } from 'twenty-shared/constants';
import { ConnectedAccountProvider } from 'twenty-shared/types';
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
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-server-unreachable-wake-up-owner-type.constant';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';

const GIVE_UP_DELAY_MS = 7 * 24 * 60 * 60 * 1000;
const RECHECK_DELAY_MS = 24 * 60 * 60 * 1000;
const ATTEMPT_COUNT_TTL_MS = 8 * 24 * 60 * 60 * 1000;
const GIVE_UP_MIN_ATTEMPTS = 50;
const OUTAGE_MIN_CHANNEL_COUNT = 20;
const OUTAGE_UNREACHABLE_RATIO = 0.5;
const WAKE_UP_KEY = 'server-unreachable';

@Injectable()
export class CalendarServerUnreachableWakeUpService
  implements PendingWakeUpOwnerHandler<null>, OnModuleInit
{
  constructor(
    private readonly pendingWakeUpOwnerHandlerRegistryService: PendingWakeUpOwnerHandlerRegistryService,
    private readonly pendingWakeUpService: PendingWakeUpService,
    @InjectCacheStorage(CacheStorageNamespace.ModuleCalendar)
    private readonly cacheStorage: CacheStorageService,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly calendarChannelSyncStatusService: CalendarChannelSyncStatusService,
  ) {}

  onModuleInit(): void {
    this.pendingWakeUpOwnerHandlerRegistryService.register(
      CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
      this,
    );
  }

  async recordUnreachableAttempt({
    workspaceId,
    calendarChannelId,
  }: {
    workspaceId: string;
    calendarChannelId: string;
  }): Promise<void> {
    const attemptCountCacheKey = `server-unreachable-attempts:${workspaceId}:${calendarChannelId}`;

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
        type: CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
        id: calendarChannelId,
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
    const { workspaceId, ownerId: calendarChannelId } = wakeUp;
    const attemptCountCacheKey = `server-unreachable-attempts:${workspaceId}:${calendarChannelId}`;

    const attemptCount =
      await this.cacheStorage.get<number>(attemptCountCacheKey);

    const calendarChannel = await this.calendarChannelRepository.findOne({
      select: { id: true, isSyncEnabled: true },
      where: { id: calendarChannelId, workspaceId },
    });

    if (
      !isDefined(attemptCount) ||
      !isDefined(calendarChannel) ||
      !calendarChannel.isSyncEnabled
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

    await this.calendarChannelSyncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport(
      [calendarChannelId],
      workspaceId,
      SERVER_UNREACHABLE_AUTH_FAILED_REASON,
    );

    await this.cacheStorage.del(attemptCountCacheKey);
  }

  private async isServerOutageWidespread(): Promise<boolean> {
    const [unreachableChannelCount, channelCount] = await Promise.all([
      this.coreDataSource
        .query(
          `SELECT count(*) FROM "core"."pendingWakeUp" WHERE "ownerType" = $1`,
          [CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE],
        )
        .then(([{ count }]: { count: string }[]) => Number(count)),
      this.calendarChannelRepository.count({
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
