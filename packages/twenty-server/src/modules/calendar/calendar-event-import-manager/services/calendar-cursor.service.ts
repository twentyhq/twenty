import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';

const ONE_WEEK_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

// The events to import only live in Redis, so a cursor is saved only once all of them are
// imported: if Redis loses them, the next list fetch lists them again from the saved cursor.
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
    const calendarEventsToImportCount = await this.cacheStorage.getSetLength(
      `calendar-events-to-import:${workspaceId}:${calendarChannelId}`,
    );

    await this.cacheStorage.mset<string | number>([
      {
        key: `calendar-events-to-import-sync-cursor:${workspaceId}:${calendarChannelId}`,
        value: nextSyncCursor,
        ttl: ONE_WEEK_IN_MILLISECONDS,
      },
      {
        key: `calendar-events-to-import-total:${workspaceId}:${calendarChannelId}`,
        value: calendarEventsToImportCount,
        ttl: ONE_WEEK_IN_MILLISECONDS,
      },
      {
        key: `calendar-events-imported:${workspaceId}:${calendarChannelId}`,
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
      `calendar-events-imported:${workspaceId}:${calendarChannelId}`,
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
    const stagedCursorKey = `calendar-events-to-import-sync-cursor:${workspaceId}:${calendarChannelId}`;

    const stagedCursor = await this.cacheStorage.get<string>(stagedCursorKey);

    const [totalEventsToImportCount, importedEventsCount] =
      await this.cacheStorage.mget<number>([
        `calendar-events-to-import-total:${workspaceId}:${calendarChannelId}`,
        `calendar-events-imported:${workspaceId}:${calendarChannelId}`,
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
    await this.cacheStorage.mdel([
      `calendar-events-to-import-sync-cursor:${workspaceId}:${calendarChannelId}`,
      `calendar-events-to-import-total:${workspaceId}:${calendarChannelId}`,
      `calendar-events-imported:${workspaceId}:${calendarChannelId}`,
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
