import { Test } from '@nestjs/testing';

import { EntityEventsToDbListener } from 'src/engine/api/graphql/workspace-query-runner/listeners/entity-events-to-db.listener';
import { WorkspaceEventSinkService } from 'src/engine/core-modules/event-logs/ingest/workspace-event-sink.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { DispatchRecordEventTriggersJob } from 'src/engine/core-modules/trigger/jobs/dispatch-record-event-triggers.job';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { ObjectRecordEventPublisher } from 'src/engine/subscriptions/object-record-event/object-record-event-publisher';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { TimelineActivityRoutingPlanService } from 'src/modules/timeline/services/timeline-activity-routing-plan.service';

const UPSERTED_BATCH = {
  name: 'person.upserted',
  workspaceId: 'workspace-id',
  objectMetadata: getFlatObjectMetadataMock({
    id: 'person-id',
    universalIdentifier: 'person-universal-identifier',
    nameSingular: 'person',
  }),
  events: [],
};

const buildFlatTrigger = (
  target: { logicFunctionId: string } | { agentId: string },
) => ({
  type: 'DATABASE_EVENT',
  settings: { objectMetadataId: 'person-id', action: 'upserted' },
  isActive: true,
  logicFunctionId: null,
  agentId: null,
  workflowId: null,
  ...target,
});

describe('EntityEventsToDbListener', () => {
  const add = jest.fn();
  const getOrRecompute = jest.fn();
  let listener: EntityEventsToDbListener;

  beforeEach(async () => {
    jest.resetAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        EntityEventsToDbListener,
        ...[
          MessageQueue.entityEventsToDbQueue,
          MessageQueue.eventLogQueue,
          MessageQueue.webhookQueue,
        ].map((queue) => ({ provide: getQueueToken(queue), useValue: {} })),
        {
          provide: getQueueToken(MessageQueue.triggerQueue),
          useValue: { add },
        },
        { provide: ObjectRecordEventPublisher, useValue: {} },
        { provide: TimelineActivityRoutingPlanService, useValue: {} },
        { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
        { provide: WorkspaceEventSinkService, useValue: {} },
        {
          provide: TriggerRowsReadinessService,
          useValue: {
            findTargetTypesWithoutReadyTriggerRows: async () => [],
          },
        },
      ],
    }).compile();

    listener = module.get(EntityEventsToDbListener);
  });

  const readDispatchedTargetTypes = () =>
    add.mock.calls.map(([jobName, { targetTypes }]) => {
      expect(jobName).toBe(DispatchRecordEventTriggersJob.name);

      return targetTypes;
    });

  it('should dispatch each listening target in its own job, so that one can be retried alone', async () => {
    getOrRecompute.mockResolvedValue({
      flatTriggerMaps: {
        byUniversalIdentifier: {
          'function-trigger': buildFlatTrigger({ logicFunctionId: 'function' }),
          'agent-trigger': buildFlatTrigger({ agentId: 'agent' }),
        },
      },
    });

    await listener.handleUpsert(UPSERTED_BATCH);

    expect(readDispatchedTargetTypes()).toEqual([
      ['LOGIC_FUNCTION'],
      ['AGENT'],
    ]);
  });

  it('should enqueue nothing when no trigger listens', async () => {
    getOrRecompute.mockResolvedValue({
      flatTriggerMaps: { byUniversalIdentifier: {} },
    });

    await listener.handleUpsert(UPSERTED_BATCH);

    expect(add).not.toHaveBeenCalled();
  });
});
