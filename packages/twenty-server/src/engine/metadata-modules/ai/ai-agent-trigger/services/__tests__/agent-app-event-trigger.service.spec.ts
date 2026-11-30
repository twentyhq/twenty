import { Test } from '@nestjs/testing';

import { type EventOccurrence } from 'twenty-shared/application';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { AgentAppEventTriggerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-app-event-trigger.service';
import { AgentTriggerThrottlerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-throttler.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

const FLAT_AGENT_MAPS = {
  byUniversalIdentifier: {
    'agent-id': {
      id: 'agent-id',
      universalIdentifier: 'agent-id',
      applicationId: APPLICATION_ID,
      applicationUniversalIdentifier: 'application-universal-identifier',
      isActive: true,
      overrides: null,
      triggers: [
        {
          id: 'trigger-id',
          type: 'APP_EVENT',
          isActive: true,
          instructions: null,
          settings: { eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER },
        },
      ],
    },
  },
};

describe('AgentAppEventTriggerService', () => {
  const claims = new Set<string>();
  let messageQueueService: { add: jest.Mock };
  let throttler: { consumeAvailableRuns: jest.Mock; refundRuns: jest.Mock };
  let service: AgentAppEventTriggerService;

  const triggerAgents = () =>
    service.triggerAgents({
      workspaceId: WORKSPACE_ID,
      applicationId: APPLICATION_ID,
      eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
      occurrence: OCCURRENCE,
    });

  beforeEach(async () => {
    claims.clear();
    messageQueueService = { add: jest.fn().mockResolvedValue(undefined) };
    throttler = {
      consumeAvailableRuns: jest.fn().mockResolvedValue(1),
      refundRuns: jest.fn().mockResolvedValue(undefined),
    };

    const cacheStorage = {
      setIfAbsent: jest.fn(async (key: string) => {
        if (claims.has(key)) {
          return false;
        }

        claims.add(key);

        return true;
      }),
      del: jest.fn(async (key: string) => {
        claims.delete(key);
      }),
    };

    const module = await Test.createTestingModule({
      providers: [
        AgentAppEventTriggerService,
        {
          provide: getQueueToken(MessageQueue.aiQueue),
          useValue: messageQueueService,
        },
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest
              .fn()
              .mockResolvedValue({ flatAgentMaps: FLAT_AGENT_MAPS }),
          },
        },
        { provide: AgentTriggerThrottlerService, useValue: throttler },
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: cacheStorage,
        },
      ],
    }).compile();

    service = module.get(AgentAppEventTriggerService);
  });

  it('should spend one run and queue the agent once for a retried occurrence', async () => {
    await triggerAgents();
    await triggerAgents();

    expect(throttler.consumeAvailableRuns).toHaveBeenCalledTimes(1);
    expect(messageQueueService.add).toHaveBeenCalledTimes(1);
    expect(messageQueueService.add).toHaveBeenCalledWith(
      'RunAgentTriggerJob',
      expect.objectContaining({
        payload: { type: 'APP_EVENT', occurrence: OCCURRENCE },
      }),
      expect.objectContaining({
        id: 'appEvent.occurrence-id.agent-id.trigger-id',
      }),
    );
  });

  it('should refund the run and let a retry queue it when the enqueue is refused', async () => {
    messageQueueService.add.mockRejectedValueOnce(new Error('Queue full'));

    await expect(triggerAgents()).rejects.toThrow('Queue full');

    expect(throttler.refundRuns).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      agentId: 'agent-id',
      runCount: 1,
    });

    await triggerAgents();

    expect(messageQueueService.add).toHaveBeenCalledTimes(2);
  });

  it('should skip without keeping the claim when the run limit is reached', async () => {
    throttler.consumeAvailableRuns.mockResolvedValueOnce(0);

    await triggerAgents();

    expect(messageQueueService.add).not.toHaveBeenCalled();

    await triggerAgents();

    expect(messageQueueService.add).toHaveBeenCalledTimes(1);
  });

  it('should release the claim when checking the run limit fails', async () => {
    throttler.consumeAvailableRuns.mockRejectedValueOnce(
      new Error('Redis unavailable'),
    );

    await expect(triggerAgents()).rejects.toThrow('Redis unavailable');

    expect(throttler.refundRuns).not.toHaveBeenCalled();

    await triggerAgents();

    expect(messageQueueService.add).toHaveBeenCalledTimes(1);
  });
});
