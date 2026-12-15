import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { getCalendarImportCacheKeys } from 'src/modules/calendar/common/utils/get-calendar-import-cache-keys.util';

const ONE_WEEK_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

// Events to import live only in Redis, so a cursor is saved once all of them are imported
@Injectable()
export class CalendarCursorService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.ModuleCalendar)
    private readonly cacheStorage: CacheStorageService,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
  ) {}

  public async stageCursor({
    calendarChannelId,
    workspaceId,
    nextSyncCursor,
  }: {
    calendarChannelId: string;
    workspaceId: string;
    nextSyncCursor: string;
  }) {
    const cacheKeys = getCalendarImportCacheKeys({
      workspaceId,
      calendarChannelId,
    });

    const calendarEventsToImportCount = await this.cacheStorage.getSetLength(
      cacheKeys.eventIdsToImport,
    );

    await this.cacheStorage.mset<string | number>([
      {
        key: cacheKeys.stagedSyncCursor,
        value: nextSyncCursor,
        ttl: ONE_WEEK_IN_MILLISECONDS,
      },
      {
        key: cacheKeys.totalEventsToImport,
        value: calendarEventsToImportCount,
        ttl: ONE_WEEK_IN_MILLISECONDS,
      },
      {
        key: cacheKeys.importedEvents,
        value: 0,
        ttl: ONE_WEEK_IN_MILLISECONDS,
      },
    ]);
  }

  public async countImportedEvents({
    calendarChannelId,
    workspaceId,
    importedEventsCount,
  }: {
    calendarChannelId: string;
    workspaceId: string;
    importedEventsCount: number;
  }) {
    await this.cacheStorage.incrBy(
      getCalendarImportCacheKeys({ workspaceId, calendarChannelId })
        .importedEvents,
      importedEventsCount,
    );
  }

  public async commitStagedCursorIfAllEventsImported({
    calendarChannelId,
    workspaceId,
  }: {
    calendarChannelId: string;
    workspaceId: string;
  }) {
    const cacheKeys = getCalendarImportCacheKeys({
      workspaceId,
      calendarChannelId,
    });

    const stagedCursor = await this.cacheStorage.get<string>(
      cacheKeys.stagedSyncCursor,
    );

    const [totalEventsToImportCount, importedEventsCount] =
      await this.cacheStorage.mget<number>([
        cacheKeys.totalEventsToImport,
        cacheKeys.importedEvents,
      ]);

    await this.discardStagedCursor({ calendarChannelId, workspaceId });

    // A missing counter means Redis lost the import state: leave the cursor where it was
    if (
      !isNonEmptyString(stagedCursor) ||
      !isDefined(totalEventsToImportCount) ||
      !isDefined(importedEventsCount) ||
      importedEventsCount < totalEventsToImportCount
    ) {
      return;
    }

    await this.updateCursor({
      calendarChannelId,
      workspaceId,
      nextSyncCursor: stagedCursor,
    });
  }

  public async discardStagedCursor({
    calendarChannelId,
    workspaceId,
  }: {
    calendarChannelId: string;
    workspaceId: string;
  }) {
    const { stagedSyncCursor, totalEventsToImport, importedEvents } =
      getCalendarImportCacheKeys({ workspaceId, calendarChannelId });

    await this.cacheStorage.mdel([
      stagedSyncCursor,
      totalEventsToImport,
      importedEvents,
    ]);
  }

  public async updateCursor({
    calendarChannelId,
    workspaceId,
    nextSyncCursor,
  }: {
    calendarChannelId: string;
    workspaceId: string;
    nextSyncCursor: string;
  }) {
    await this.calendarChannelRepository.update(
      { id: calendarChannelId, workspaceId },
      { syncCursor: nextSyncCursor },
    );
  }
}
