import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';

import { SERVER_UNREACHABLE_AUTH_FAILED_REASON } from 'twenty-shared/constants';
import { MessageChannelSyncStatus } from 'twenty-shared/types';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { PendingWakeUpEntity } from 'src/engine/core-modules/pending-wake-up/entities/pending-wake-up.entity';
import { PendingWakeUpOwnerHandlerRegistryService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-owner-handler-registry.service';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import { MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE } from 'src/modules/messaging/message-import-manager/constants/messaging-server-unreachable-wake-up-owner-type.constant';
import { MessagingServerUnreachableWakeUpService } from 'src/modules/messaging/message-import-manager/services/messaging-server-unreachable-wake-up.service';

const WORKSPACE_ID = 'workspace-id';
const CHANNEL_ID = 'message-channel-id';
const ATTEMPT_COUNT_CACHE_KEY = `server-unreachable-attempts:${WORKSPACE_ID}:${CHANNEL_ID}`;
const DAY_MS = 24 * 60 * 60 * 1000;

const wakeUp = {
  id: 'wake-up-id',
  workspaceId: WORKSPACE_ID,
  ownerType: MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
  ownerId: CHANNEL_ID,
  ownerKey: 'server-unreachable',
} as PendingWakeUpEntity;

describe('MessagingServerUnreachableWakeUpService', () => {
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
  const messageChannelRepository = { findOne: jest.fn(), count: jest.fn() };
  const coreDataSource = { query: jest.fn() };
  const syncStatusService = { markAsFailed: jest.fn() };
  let service: MessagingServerUnreachableWakeUpService;

  beforeEach(async () => {
    jest.clearAllMocks();
    messageChannelRepository.findOne.mockResolvedValue({
      id: CHANNEL_ID,
      isSyncEnabled: true,
    });
    messageChannelRepository.count.mockResolvedValue(100);
    coreDataSource.query.mockResolvedValue([{ count: '1' }]);
    pendingWakeUpService.claim.mockResolvedValue(wakeUp);

    const module = await Test.createTestingModule({
      providers: [
        MessagingServerUnreachableWakeUpService,
        {
          provide: PendingWakeUpOwnerHandlerRegistryService,
          useValue: { register: jest.fn() },
        },
        { provide: PendingWakeUpService, useValue: pendingWakeUpService },
        {
          provide: CacheStorageNamespace.ModuleMessaging,
          useValue: cacheStorage,
        },
        {
          provide: getRepositoryToken(MessageChannelEntity),
          useValue: messageChannelRepository,
        },
        { provide: getDataSourceToken(), useValue: coreDataSource },
        {
          provide: MessageChannelSyncStatusService,
          useValue: syncStatusService,
        },
      ],
    }).compile();

    service = module.get(MessagingServerUnreachableWakeUpService);
  });

  describe('recordUnreachableAttempt', () => {
    it('schedules the give-up check a week after the first failed attempt', async () => {
      cacheStorage.incrBy.mockResolvedValue(1);

      await service.recordUnreachableAttempt({
        workspaceId: WORKSPACE_ID,
        messageChannelId: CHANNEL_ID,
      });

      expect(cacheStorage.incrBy).toHaveBeenCalledWith(
        ATTEMPT_COUNT_CACHE_KEY,
        1,
      );
      expect(pendingWakeUpService.arm).toHaveBeenCalledTimes(1);

      const [{ owner, condition }] = pendingWakeUpService.arm.mock.calls[0];

      expect(owner).toEqual({
        type: MESSAGING_SERVER_UNREACHABLE_WAKE_UP_OWNER_TYPE,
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
        messageChannelId: CHANNEL_ID,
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
      expect(syncStatusService.markAsFailed).not.toHaveBeenCalled();
    });

    it('lets the check go when sync was turned off', async () => {
      cacheStorage.get.mockResolvedValue(80);
      messageChannelRepository.findOne.mockResolvedValue({
        id: CHANNEL_ID,
        isSyncEnabled: false,
      });

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.claim).toHaveBeenCalled();
      expect(syncStatusService.markAsFailed).not.toHaveBeenCalled();
    });

    it('checks again the next day when too few attempts failed', async () => {
      cacheStorage.get.mockResolvedValue(49);

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.rearm).toHaveBeenCalledWith({
        wakeUp,
        resumeAt: expect.any(Date),
      });
      expect(syncStatusService.markAsFailed).not.toHaveBeenCalled();
    });

    it('checks again the next day while most IMAP servers are unreachable at once', async () => {
      cacheStorage.get.mockResolvedValue(80);
      coreDataSource.query.mockResolvedValue([{ count: '60' }]);

      await service.resolve({ wakeUp });

      expect(pendingWakeUpService.rearm).toHaveBeenCalled();
      expect(syncStatusService.markAsFailed).not.toHaveBeenCalled();
    });

    it('asks the user to reconnect after a week and enough failed attempts', async () => {
      cacheStorage.get.mockResolvedValue(80);

      await service.resolve({ wakeUp });

      expect(syncStatusService.markAsFailed).toHaveBeenCalledWith({
        messageChannelIds: [CHANNEL_ID],
        workspaceId: WORKSPACE_ID,
        syncStatus: MessageChannelSyncStatus.FAILED_INSUFFICIENT_PERMISSIONS,
        authFailedReason: SERVER_UNREACHABLE_AUTH_FAILED_REASON,
      });
      expect(cacheStorage.del).toHaveBeenCalledWith(ATTEMPT_COUNT_CACHE_KEY);
    });

    it('does nothing when another resolution already claimed the check', async () => {
      cacheStorage.get.mockResolvedValue(80);
      pendingWakeUpService.claim.mockResolvedValue(null);

      await service.resolve({ wakeUp });

      expect(syncStatusService.markAsFailed).not.toHaveBeenCalled();
    });
  });
});
