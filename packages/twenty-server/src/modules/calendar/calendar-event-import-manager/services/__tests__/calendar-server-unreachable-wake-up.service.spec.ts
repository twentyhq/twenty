import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';

import { SERVER_UNREACHABLE_AUTH_FAILED_REASON } from 'twenty-shared/constants';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { PendingWakeUpEntity } from 'src/engine/core-modules/pending-wake-up/entities/pending-wake-up.entity';
import { PendingWakeUpOwnerHandlerRegistryService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-owner-handler-registry.service';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-server-unreachable-wake-up-owner-type.constant';
import { CalendarServerUnreachableWakeUpService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-server-unreachable-wake-up.service';
import { CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';

const WORKSPACE_ID = 'workspace-id';
const CHANNEL_ID = 'calendar-channel-id';
const ATTEMPT_COUNT_CACHE_KEY = `server-unreachable-attempts:${WORKSPACE_ID}:${CHANNEL_ID}`;
const DAY_MS = 24 * 60 * 60 * 1000;

const wakeUp = {
  id: 'wake-up-id',
  workspaceId: WORKSPACE_ID,
  ownerType: CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
  ownerId: CHANNEL_ID,
  ownerKey: 'server-unreachable',
} as PendingWakeUpEntity;

describe('CalendarServerUnreachableWakeUpService', () => {
  const cacheStorage = {
    incrBy: jest.fn(),
    expire: jest.fn(),
    get: jest.fn(),
    del: jest.fn(),
  };
  const pendingWakeUpService = {
    arm: jest.fn(),
    rearm: jest.fn(),
    claim: jest.fn(),
  };
  const calendarChannelRepository = { findOne: jest.fn(), count: jest.fn() };
  const coreDataSource = { query: jest.fn() };
  const syncStatusService = {
    markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport:
      jest.fn(),
  };
  let service: CalendarServerUnreachableWakeUpService;

  beforeEach(async () => {
    jest.clearAllMocks();
    calendarChannelRepository.findOne.mockResolvedValue({
      id: CHANNEL_ID,
      isSyncEnabled: true,
    });
    calendarChannelRepository.count.mockResolvedValue(100);
    coreDataSource.query.mockResolvedValue([{ count: '1' }]);
    pendingWakeUpService.claim.mockResolvedValue(wakeUp);

    const module = await Test.createTestingModule({
      providers: [
        CalendarServerUnreachableWakeUpService,
        {
          provide: PendingWakeUpOwnerHandlerRegistryService,
          useValue: { register: jest.fn() },
        },
        { provide: PendingWakeUpService, useValue: pendingWakeUpService },
        {
          provide: CacheStorageNamespace.ModuleCalendar,
          useValue: cacheStorage,
        },
        {
          provide: getRepositoryToken(CalendarChannelEntity),
          useValue: calendarChannelRepository,
        },
        { provide: getDataSourceToken(), useValue: coreDataSource },
        {
          provide: CalendarChannelSyncStatusService,
          useValue: syncStatusService,
        },
      ],
    }).compile();

    service = module.get(CalendarServerUnreachableWakeUpService);
  });

  describe('recordUnreachableAttempt', () => {
    it('schedules the give-up check a week after the first failed attempt', async () => {
      cacheStorage.incrBy.mockResolvedValue(1);

      await service.recordUnreachableAttempt({
        workspaceId: WORKSPACE_ID,
        calendarChannelId: CHANNEL_ID,
      });

      expect(cacheStorage.incrBy).toHaveBeenCalledWith(
        ATTEMPT_COUNT_CACHE_KEY,
        1,
      );
      expect(pendingWakeUpService.arm).toHaveBeenCalledTimes(1);

      const [{ owner, condition }] = pendingWakeUpService.arm.mock.calls[0];

      expect(owner).toEqual({
        type: CALENDAR_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
        id: CHANNEL_ID,
        key: 'server-unreachable',
      });
      expect(new Date(condition.resumeAt).getTime() - Date.now()).toBeCloseTo(
        7 * DAY_MS,
        -4,
      );
    });

    it('only counts later attempts, keeping the original give-up check', async () => {
      cacheStorage.incrBy.mockResolvedValue(12);

      await service.recordUnreachableAttempt({
        workspaceId: WORKSPACE_ID,
        calendarChannelId: CHANNEL_ID,
      });

      expect(cacheStorage.expire).toHaveBeenCalled();
      expect(pendingWakeUpService.arm).not.toHaveBeenCalled();
    });
  });

  describe('resolve', () => {
    it('lets the check go once the server answered again', async () => {
      cacheStorage.get.mockResolvedValue(undefined);

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.claim).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        wakeUpId: wakeUp.id,
      });
      expect(
        syncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport,
      ).not.toHaveBeenCalled();
    });

    it('lets the check go when sync was turned off', async () => {
      cacheStorage.get.mockResolvedValue(80);
      calendarChannelRepository.findOne.mockResolvedValue({
        id: CHANNEL_ID,
        isSyncEnabled: false,
      });

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.claim).toHaveBeenCalled();
      expect(
        syncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport,
      ).not.toHaveBeenCalled();
    });

    it('checks again the next day when too few attempts failed', async () => {
      cacheStorage.get.mockResolvedValue(49);

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.rearm).toHaveBeenCalledWith({
        wakeUp,
        resumeAt: expect.any(Date),
      });
      expect(
        syncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport,
      ).not.toHaveBeenCalled();
    });

    it('checks again the next day while most CalDAV servers are unreachable at once', async () => {
      cacheStorage.get.mockResolvedValue(80);
      coreDataSource.query.mockResolvedValue([{ count: '60' }]);

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.rearm).toHaveBeenCalled();
      expect(
        syncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport,
      ).not.toHaveBeenCalled();
    });

    it('asks the user to reconnect after a week and enough failed attempts', async () => {
      cacheStorage.get.mockResolvedValue(80);

      await service.resolve({ wakeUp });

      expect(
        syncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport,
      ).toHaveBeenCalledWith(
        [CHANNEL_ID],
        WORKSPACE_ID,
        SERVER_UNREACHABLE_AUTH_FAILED_REASON,
      );
      expect(cacheStorage.del).toHaveBeenCalledWith(ATTEMPT_COUNT_CACHE_KEY);
    });

    it('does nothing when another resolution already claimed the check', async () => {
      cacheStorage.get.mockResolvedValue(80);
      pendingWakeUpService.claim.mockResolvedValue(null);

      await service.resolve({ wakeUp });

      expect(
        syncStatusService.markAsFailedInsufficientPermissionsAndFlushCalendarEventsToImport,
      ).not.toHaveBeenCalled();
    });
  });
});
