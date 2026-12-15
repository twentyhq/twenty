import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { isNumber } from '@sniptt/guards';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceInternalImportService } from 'src/engine/core-modules/workspace/services/workspace-internal-import.service';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { BlocklistRepository } from 'src/modules/blocklist/repositories/blocklist.repository';
import { CalendarEventCleanerService } from 'src/modules/calendar/calendar-event-cleaner/services/calendar-event-cleaner.service';
import {
  CalendarEventImportDriverException,
  CalendarEventImportDriverExceptionCode,
} from 'src/modules/calendar/calendar-event-import-manager/drivers/exceptions/calendar-event-import-driver.exception';
import { CalendarCursorService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-cursor.service';
import { CalendarEventImportErrorHandlerService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-event-import-exception-handler.service';
import { CalendarEventsImportService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-events-import.service';
import { CalendarImportEventsService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-import-events.service';
import { CalendarSaveEventsService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-save-events.service';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';
import { EmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/services/email-alias-manager.service';

const WORKSPACE_ID = 'workspace-id';
const CALENDAR_CHANNEL_ID = 'calendar-channel-id';
const EVENT_IDS_TO_IMPORT_CACHE_KEY = `calendar-events-to-import:${WORKSPACE_ID}:${CALENDAR_CHANNEL_ID}`;

const buildInMemorySetCacheStorage = () => {
  const sets = new Map<string, Set<string>>();
  const values = new Map<string, unknown>();

  return {
    sets,
    values,
    get: jest.fn(async (key: string) => values.get(key)),
    mget: jest.fn(async (keys: string[]) => keys.map((key) => values.get(key))),
    mset: jest.fn(async (entries: Array<{ key: string; value: unknown }>) => {
      entries.forEach(({ key, value }) => values.set(key, value));
    }),
    mdel: jest.fn(async (keys: string[]) => {
      keys.forEach((key) => values.delete(key));
    }),
    incrBy: jest.fn(async (key: string, increment: number) => {
      const currentValue = values.get(key);
      const value = (isNumber(currentValue) ? currentValue : 0) + increment;

      values.set(key, value);

      return value;
    }),
    getSetLength: jest.fn(async (key: string) => sets.get(key)?.size ?? 0),
    setAdd: jest.fn(async (key: string, values: string[]) => {
      const set = sets.get(key) ?? new Set<string>();

      values.forEach((value) => set.add(value));
      sets.set(key, set);
    }),
    setPop: jest.fn(async (key: string, size: number) => {
      const members = [...(sets.get(key) ?? [])].slice(0, size);

      members.forEach((member) => sets.get(key)?.delete(member));

      return members;
    }),
  };
};

describe('CalendarEventsImportService', () => {
  const calendarChannel = {
    id: CALENDAR_CHANNEL_ID,
    handle: 'user@example.com',
    excludePrivateEvents: false,
  } as CalendarChannelEntity;
  const connectedAccount = {
    id: 'connected-account-id',
    userWorkspaceId: 'user-workspace-id',
    handleAliases: [],
  } as unknown as ConnectedAccountEntity;

  let cacheStorage: ReturnType<typeof buildInMemorySetCacheStorage>;
  const calendarImportEventsService = { getCalendarEvents: jest.fn() };
  const errorHandlerService = { handleDriverException: jest.fn() };
  const syncStatusService = {
    markAsCalendarEventsImportOngoing: jest.fn(),
    markAsCalendarEventsImportPending: jest.fn(),
    markAsCalendarEventSyncCompleted: jest.fn(),
  };
  const calendarChannelRepository = { update: jest.fn() };
  let service: CalendarEventsImportService;
  let calendarCursorService: CalendarCursorService;

  beforeEach(async () => {
    jest.clearAllMocks();
    cacheStorage = buildInMemorySetCacheStorage();

    const module = await Test.createTestingModule({
      providers: [
        CalendarEventsImportService,
        CalendarCursorService,
        {
          provide: getRepositoryToken(CalendarChannelEntity),
          useValue: calendarChannelRepository,
        },
        {
          provide: CacheStorageNamespace.ModuleCalendar,
          useValue: cacheStorage,
        },
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: (callback: () => Promise<void>) =>
              callback(),
            getRepositoryWithoutPermissionChecks: () => ({
              findOne: jest.fn().mockResolvedValue(null),
            }),
          },
        },
        {
          provide: BlocklistRepository,
          useValue: {
            getEntriesApplicableToWorkspaceMember: jest
              .fn()
              .mockResolvedValue([]),
          },
        },
        { provide: CalendarEventCleanerService, useValue: {} },
        {
          provide: CalendarChannelSyncStatusService,
          useValue: syncStatusService,
        },
        {
          provide: CalendarSaveEventsService,
          useValue: {
            saveCalendarEventsAndEnqueueContactCreationJob: jest.fn(),
          },
        },
        {
          provide: CalendarEventImportErrorHandlerService,
          useValue: errorHandlerService,
        },
        {
          provide: CalendarImportEventsService,
          useValue: calendarImportEventsService,
        },
        { provide: EmailAliasManagerService, useValue: {} },
        {
          provide: getRepositoryToken(UserWorkspaceEntity),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: WorkspaceInternalImportService,
          useValue: {
            isInternalImportEnabled: jest.fn().mockResolvedValue(false),
          },
        },
      ],
    }).compile();

    service = module.get(CalendarEventsImportService);
    calendarCursorService = module.get(CalendarCursorService);
  });

  const stageEventsToImport = async (eventIds: string[]) => {
    await cacheStorage.setAdd(EVENT_IDS_TO_IMPORT_CACHE_KEY, eventIds);
    await calendarCursorService.stageCursor({
      calendarChannelId: CALENDAR_CHANNEL_ID,
      workspaceId: WORKSPACE_ID,
      nextSyncCursor: 'next-sync-cursor',
    });
  };

  it('saves the staged cursor once every event is imported', async () => {
    await stageEventsToImport(['event-1', 'event-2']);
    calendarImportEventsService.getCalendarEvents.mockResolvedValueOnce([]);

    await service.processCalendarEventsImport(
      calendarChannel,
      connectedAccount,
      WORKSPACE_ID,
    );

    expect(calendarChannelRepository.update).toHaveBeenCalledWith(
      { id: CALENDAR_CHANNEL_ID, workspaceId: WORKSPACE_ID },
      { syncCursor: 'next-sync-cursor' },
    );
  });

  it('keeps the previous cursor when the events to import are lost', async () => {
    await stageEventsToImport(['event-1', 'event-2']);
    cacheStorage.sets.delete(EVENT_IDS_TO_IMPORT_CACHE_KEY);

    await service.processCalendarEventsImport(
      calendarChannel,
      connectedAccount,
      WORKSPACE_ID,
    );

    expect(
      syncStatusService.markAsCalendarEventSyncCompleted,
    ).toHaveBeenCalledWith([CALENDAR_CHANNEL_ID], WORKSPACE_ID);
    expect(calendarChannelRepository.update).not.toHaveBeenCalled();
  });

  it('keeps the previous cursor when a popped batch never finishes importing', async () => {
    await stageEventsToImport(['event-1', 'event-2']);
    await cacheStorage.setPop(EVENT_IDS_TO_IMPORT_CACHE_KEY, 1);
    calendarImportEventsService.getCalendarEvents.mockResolvedValueOnce([]);

    await service.processCalendarEventsImport(
      calendarChannel,
      connectedAccount,
      WORKSPACE_ID,
    );

    expect(cacheStorage.sets.get(EVENT_IDS_TO_IMPORT_CACHE_KEY)!.size).toBe(0);
    expect(calendarChannelRepository.update).not.toHaveBeenCalled();
  });

  it('fetches a batch again after a temporary failure', async () => {
    await cacheStorage.setAdd(EVENT_IDS_TO_IMPORT_CACHE_KEY, [
      'event-1',
      'event-2',
    ]);

    calendarImportEventsService.getCalendarEvents
      .mockRejectedValueOnce(
        new CalendarEventImportDriverException(
          'Microsoft Graph API UnknownError 502 error: Bad Gateway',
          CalendarEventImportDriverExceptionCode.TEMPORARY_ERROR,
        ),
      )
      .mockResolvedValueOnce([]);

    await service.processCalendarEventsImport(
      calendarChannel,
      connectedAccount,
      WORKSPACE_ID,
    );

    expect(errorHandlerService.handleDriverException).toHaveBeenCalledWith(
      expect.objectContaining({
        code: CalendarEventImportDriverExceptionCode.TEMPORARY_ERROR,
      }),
      expect.anything(),
      calendarChannel,
      WORKSPACE_ID,
    );
    expect([...cacheStorage.sets.get(EVENT_IDS_TO_IMPORT_CACHE_KEY)!]).toEqual([
      'event-1',
      'event-2',
    ]);

    await service.processCalendarEventsImport(
      calendarChannel,
      connectedAccount,
      WORKSPACE_ID,
    );

    expect(
      calendarImportEventsService.getCalendarEvents,
    ).toHaveBeenLastCalledWith(connectedAccount, ['event-1', 'event-2']);
    expect(cacheStorage.sets.get(EVENT_IDS_TO_IMPORT_CACHE_KEY)!.size).toBe(0);
    expect(
      syncStatusService.markAsCalendarEventSyncCompleted,
    ).toHaveBeenCalledWith([CALENDAR_CHANNEL_ID], WORKSPACE_ID);
  });
});
