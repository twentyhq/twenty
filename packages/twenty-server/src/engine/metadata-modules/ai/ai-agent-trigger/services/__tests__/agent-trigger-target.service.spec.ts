import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import { type EventOccurrence } from 'twenty-shared/application';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { AGENT_TRIGGER_RUN_LIMITS } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-run-limits.constant';
import { AgentTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-target.service';
import { AgentTriggerThrottlerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-throttler.service';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

const WORKSPACE_ID = 'workspace-id';
const AGENT_ID = 'agent-id';
const TRIGGER_ID = 'trigger-id';
const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const APPLICATION = {
  id: APPLICATION_ID,
  universalIdentifier: 'application-universal-identifier',
} as FlatApplication;

const QUEUE_SCOPE = {
  workspaceId: WORKSPACE_ID,
  applicationUniversalIdentifier: 'application-universal-identifier',
};

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

const TRIGGER_BASE = {
  universalIdentifier: TRIGGER_ID,
  applicationId: APPLICATION_ID,
  target: {
    type: 'AGENT' as const,
    agentId: AGENT_ID,
    agentTriggerId: TRIGGER_ID,
  },
};

const CRON_TRIGGER: DispatchableCronTrigger<AgentTriggerTarget> = {
  ...TRIGGER_BASE,
  type: 'CRON',
  settings: { pattern: '0 9 * * 1' },
};

const APP_EVENT_TRIGGER: DispatchableAppEventTrigger<AgentTriggerTarget> = {
  ...TRIGGER_BASE,
  type: 'APP_EVENT',
  settings: { eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER },
};

const buildDatabaseEventTrigger = (
  batchMode?: boolean,
): DispatchableDatabaseEventTrigger<AgentTriggerTarget> => ({
  ...TRIGGER_BASE,
  type: 'DATABASE_EVENT',
  settings: { objectMetadataId: 'person-id', action: 'created', batchMode },
});

const buildEvent = (
  recordId: string,
  createdByAgentId?: string,
): ObjectRecordEvent =>
  ({
    recordId,
    properties: {
      after: { createdBy: { context: { agentId: createdByAgentId } } },
    },
  }) as ObjectRecordEvent;

const buildEvents = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildEvent(`record-${index + 1}`),
  );

const buildWorkspaceEventBatch = (
  events: ObjectRecordEvent[] = [],
): WorkspaceEventBatch<ObjectRecordEvent> => ({
  name: 'person.created',
  workspaceId: WORKSPACE_ID,
  objectMetadata: getFlatObjectMetadataMock({
    universalIdentifier: 'person-uuid',
    nameSingular: 'person',
  }),
  events,
});

describe('AgentTriggerTargetService', () => {
  const claims = new Set<string>();
  let messageQueueService: { add: jest.Mock; bulkAdd: jest.Mock };
  let throttler: { consumeAvailableRuns: jest.Mock; refundRuns: jest.Mock };
  let roleIdsByTarget: { agentId: Record<string, string[]> };
  let getOrRecompute: jest.Mock;
  let areTriggerRowsReady: jest.Mock;
  let query: jest.Mock;
  let service: AgentTriggerTargetService;

  beforeEach(async () => {
    claims.clear();
    roleIdsByTarget = { agentId: { [AGENT_ID]: ['agent-role-id'] } };
    getOrRecompute = jest.fn(async () => ({ roleIdsByTarget }));
    areTriggerRowsReady = jest.fn().mockResolvedValue(true);
    query = jest.fn();
    messageQueueService = {
      add: jest.fn().mockResolvedValue(undefined),
      bulkAdd: jest.fn().mockResolvedValue(undefined),
    };
    throttler = {
      consumeAvailableRuns: jest.fn(
        async ({ requestedRunCount }: { requestedRunCount: number }) =>
          requestedRunCount,
      ),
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
        AgentTriggerTargetService,
        {
          provide: getQueueToken(MessageQueue.aiQueue),
          useValue: messageQueueService,
        },
        {
          provide: WorkspaceCacheService,
          useValue: { getOrRecompute },
        },
        { provide: AgentTriggerThrottlerService, useValue: throttler },
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: cacheStorage,
        },
        {
          provide: TriggerRowsReadinessService,
          useValue: { areTriggerRowsReady },
        },
        { provide: getDataSourceToken(), useValue: { query } },
      ],
    }).compile();

    service = module.get(AgentTriggerTargetService);
  });

  it('should act as the agent of the trigger', () => {
    expect(service.getActingAgentId?.(TRIGGER_BASE.target)).toBe(AGENT_ID);
  });

  describe('until the trigger rows are ready', () => {
    beforeEach(() => {
      areTriggerRowsReady.mockResolvedValue(false);
    });

    it('should read the triggers stored on the agents', async () => {
      getOrRecompute.mockResolvedValue({
        flatAgentMaps: {
          byUniversalIdentifier: {
            'agent-universal-identifier': {
              id: AGENT_ID,
              universalIdentifier: 'agent-universal-identifier',
              applicationId: APPLICATION_ID,
              isActive: true,
              triggers: [
                {
                  id: TRIGGER_ID,
                  type: 'DATABASE_EVENT',
                  settings: { eventName: 'person.created' },
                  isActive: true,
                  instructions: null,
                },
              ],
            },
          },
        },
      });

      await expect(service.findTriggers(WORKSPACE_ID)).resolves.toEqual([
        {
          ...TRIGGER_BASE,
          type: 'DATABASE_EVENT',
          settings: { eventName: 'person.created' },
        },
      ]);
      expect(areTriggerRowsReady).toHaveBeenCalledWith('AGENT');
      expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
        'flatAgentMaps',
      ]);
    });

    it('should name the workspaces whose agents store a cron trigger', async () => {
      query.mockResolvedValue([{ id: 'workspace-1' }]);

      await expect(
        service.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
      ).resolves.toEqual(['workspace-1']);
    });
  });

  it('should name no workspace having cron triggers outside trigger rows once the rows are ready', async () => {
    await expect(
      service.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
    ).resolves.toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });

  describe('record events', () => {
    const enqueueRecordEventRuns = ({
      events,
      batchMode,
    }: {
      events: ObjectRecordEvent[];
      batchMode?: boolean;
    }) =>
      service.enqueueRecordEventRuns({
        workspaceEventBatch: buildWorkspaceEventBatch(),
        matches: [
          {
            trigger: buildDatabaseEventTrigger(batchMode),
            application: APPLICATION,
            events,
          },
        ],
        dispatchId: 'dispatch-1',
      });

    const getEnqueuedRecordIds = (): string[][] =>
      messageQueueService.bulkAdd.mock.calls.flatMap(([, jobs]) =>
        jobs.map(
          ({ data }: { data: { payload: { events: ObjectRecordEvent[] } } }) =>
            data.payload.events.map(({ recordId }) => recordId),
        ),
      );

    it("should not match a trigger against the agent's own writes", async () => {
      const writtenByUser = buildEvent('written-by-user');
      const writtenByOtherAgent = buildEvent(
        'written-by-other-agent',
        'other-agent-id',
      );
      const trigger = buildDatabaseEventTrigger();

      const getPreparedEvents = await service.prepareRecordEventBatch?.({
        workspaceEventBatch: buildWorkspaceEventBatch([
          writtenByUser,
          buildEvent('written-by-agent', AGENT_ID),
          writtenByOtherAgent,
        ]),
        triggers: [{ trigger, application: APPLICATION }],
      });

      expect(
        getPreparedEvents?.({ trigger, application: APPLICATION }),
      ).toEqual([writtenByUser, writtenByOtherAgent]);
    });

    it('should enqueue one run per event for the role the agent had at dispatch', async () => {
      const events = buildEvents(2);

      await enqueueRecordEventRuns({ events });

      expect(throttler.consumeAvailableRuns).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        agentId: AGENT_ID,
        requestedRunCount: 2,
      });
      expect(messageQueueService.bulkAdd).toHaveBeenCalledTimes(1);
      expect(messageQueueService.bulkAdd).toHaveBeenCalledWith(
        'RunAgentTriggerJob',
        events.map((event) => ({
          data: {
            workspaceId: WORKSPACE_ID,
            agentId: AGENT_ID,
            triggerId: TRIGGER_ID,
            dispatchedRoleId: 'agent-role-id',
            payload: {
              type: 'DATABASE_EVENT',
              eventName: 'person.created',
              objectNameSingular: 'person',
              events: [event],
            },
          },
          ...QUEUE_SCOPE,
        })),
      );
    });

    it('should enqueue a run without a dispatched role for an agent that has none', async () => {
      roleIdsByTarget = { agentId: {} };

      await enqueueRecordEventRuns({ events: buildEvents(1) });

      expect(messageQueueService.bulkAdd).toHaveBeenCalledWith(
        'RunAgentTriggerJob',
        [
          expect.objectContaining({
            data: expect.objectContaining({ dispatchedRoleId: undefined }),
          }),
        ],
      );
    });

    it('should group the events of a batched trigger into runs of at most the ceiling', async () => {
      const eventCount =
        AGENT_TRIGGER_RUN_LIMITS.MAX_EVENTS_PER_BATCHED_RUN + 1;

      await enqueueRecordEventRuns({
        events: buildEvents(eventCount),
        batchMode: true,
      });

      expect(throttler.consumeAvailableRuns).toHaveBeenCalledWith(
        expect.objectContaining({ requestedRunCount: 2 }),
      );
      expect(getEnqueuedRecordIds()).toEqual([
        Array.from(
          { length: AGENT_TRIGGER_RUN_LIMITS.MAX_EVENTS_PER_BATCHED_RUN },
          (_, index) => `record-${index + 1}`,
        ),
        [`record-${eventCount}`],
      ]);
    });

    it('should enqueue only the runs left in the allowance of the agent', async () => {
      throttler.consumeAvailableRuns.mockResolvedValueOnce(2);

      await enqueueRecordEventRuns({ events: buildEvents(3) });

      expect(getEnqueuedRecordIds()).toEqual([['record-1'], ['record-2']]);
    });

    it('should enqueue nothing once the agent reached its run limit', async () => {
      throttler.consumeAvailableRuns.mockResolvedValueOnce(0);

      await enqueueRecordEventRuns({ events: buildEvents(3) });

      expect(messageQueueService.bulkAdd).not.toHaveBeenCalled();
    });
  });

  describe('cron', () => {
    const enqueueCronRun = () =>
      service.enqueueCronRun({
        trigger: CRON_TRIGGER,
        application: APPLICATION,
        workspaceId: WORKSPACE_ID,
        firedAt: new Date('2026-11-30T09:00:00.000Z'),
      });

    it('should spread ticks on the id the agent gives the trigger', () => {
      expect(
        service.getCronSpreadIdentifier({
          ...CRON_TRIGGER,
          universalIdentifier: 'row-universal-identifier',
        }),
      ).toBe(TRIGGER_ID);
    });

    it('should deduplicate ticks per trigger of an agent', async () => {
      await expect(
        service.resolveCronDeduplicationKey({
          workspaceId: WORKSPACE_ID,
          trigger: CRON_TRIGGER,
        }),
      ).resolves.toBe(`agent-cron:${WORKSPACE_ID}:${AGENT_ID}:${TRIGGER_ID}`);
    });

    it('should enqueue a run telling when the trigger fired', async () => {
      await enqueueCronRun();

      expect(throttler.consumeAvailableRuns).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        agentId: AGENT_ID,
        requestedRunCount: 1,
      });
      expect(messageQueueService.add).toHaveBeenCalledTimes(1);
      expect(messageQueueService.add).toHaveBeenCalledWith(
        'RunAgentTriggerJob',
        {
          workspaceId: WORKSPACE_ID,
          agentId: AGENT_ID,
          triggerId: TRIGGER_ID,
          payload: { type: 'CRON', firedAt: '2026-11-30T09:00:00.000Z' },
        },
        QUEUE_SCOPE,
      );
    });

    it('should not enqueue a run once the agent reached its run limit', async () => {
      throttler.consumeAvailableRuns.mockResolvedValueOnce(0);

      await enqueueCronRun();

      expect(messageQueueService.add).not.toHaveBeenCalled();
    });
  });

  describe('app events', () => {
    const enqueueAppEventRuns = () =>
      service.enqueueAppEventRuns({
        workspaceId: WORKSPACE_ID,
        emittingApplicationId: APPLICATION_ID,
        eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        occurrence: OCCURRENCE,
        triggers: [{ trigger: APP_EVENT_TRIGGER, application: APPLICATION }],
      });

    it('should only listen to the events the application of the agent emits', () => {
      const isListening = (emittingApplicationId: string) =>
        service.isListeningToAppEventEmitter({
          trigger: APP_EVENT_TRIGGER,
          emittingApplicationId,
          connectedAccountId: undefined,
        });

      expect(isListening(APPLICATION_ID)).toBe(true);
      expect(isListening('dddddddd-dddd-4ddd-8ddd-dddddddddddd')).toBe(false);
    });

    it('should spend one run and queue the agent once for a retried occurrence', async () => {
      await enqueueAppEventRuns();
      await enqueueAppEventRuns();

      expect([...claims]).toEqual([
        `agent-app-event-run:${WORKSPACE_ID}:appEvent.occurrence-id.${AGENT_ID}.${TRIGGER_ID}`,
      ]);
      expect(throttler.consumeAvailableRuns).toHaveBeenCalledTimes(1);
      expect(messageQueueService.add).toHaveBeenCalledTimes(1);
      expect(messageQueueService.add).toHaveBeenCalledWith(
        'RunAgentTriggerJob',
        {
          workspaceId: WORKSPACE_ID,
          agentId: AGENT_ID,
          triggerId: TRIGGER_ID,
          payload: { type: 'APP_EVENT', occurrence: OCCURRENCE },
        },
        {
          id: `appEvent.occurrence-id.${AGENT_ID}.${TRIGGER_ID}`,
          doNotCheckDuplicatesBasedOnPrefix: true,
          ...QUEUE_SCOPE,
        },
      );
    });

    it('should refund the run and let a retry queue it when the enqueue is refused', async () => {
      messageQueueService.add.mockRejectedValueOnce(new Error('Queue full'));

      await expect(enqueueAppEventRuns()).rejects.toThrow('Queue full');

      expect(throttler.refundRuns).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        agentId: AGENT_ID,
        runCount: 1,
      });
      expect(claims.size).toBe(0);

      await enqueueAppEventRuns();

      expect(messageQueueService.add).toHaveBeenCalledTimes(2);
    });

    it('should skip without keeping the claim when the run limit is reached', async () => {
      throttler.consumeAvailableRuns.mockResolvedValueOnce(0);

      await enqueueAppEventRuns();

      expect(messageQueueService.add).not.toHaveBeenCalled();
      expect(claims.size).toBe(0);

      await enqueueAppEventRuns();

      expect(messageQueueService.add).toHaveBeenCalledTimes(1);
    });

    it('should release the claim when checking the run limit fails', async () => {
      throttler.consumeAvailableRuns.mockRejectedValueOnce(
        new Error('Redis unavailable'),
      );

      await expect(enqueueAppEventRuns()).rejects.toThrow('Redis unavailable');

      expect(throttler.refundRuns).not.toHaveBeenCalled();

      await enqueueAppEventRuns();

      expect(messageQueueService.add).toHaveBeenCalledTimes(1);
    });
  });
});
