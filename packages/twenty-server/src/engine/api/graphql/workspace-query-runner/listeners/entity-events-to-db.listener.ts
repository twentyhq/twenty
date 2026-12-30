import { Injectable, Logger } from '@nestjs/common';

import {
  type ObjectRecordCreateEvent,
  type ObjectRecordDeleteEvent,
  type ObjectRecordDestroyEvent,
  type ObjectRecordEvent,
  type ObjectRecordNonDestructiveEvent,
  type ObjectRecordRestoreEvent,
  type ObjectRecordUpdateEvent,
  type ObjectRecordUpsertEvent,
} from 'twenty-shared/database-events';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { CreateEventLogFromInternalEvent } from 'src/engine/core-modules/event-logs/ingest/create-event-log-from-internal-event';
import { WorkspaceEventSinkService } from 'src/engine/core-modules/event-logs/ingest/workspace-event-sink.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CallWebhookJobsJob } from 'src/engine/metadata-modules/webhook/jobs/call-webhook-jobs.job';
import { WorkspaceEventBatchForWebhook } from 'src/engine/metadata-modules/webhook/types/workspace-event-batch-for-webhook.type';
import { findWebhooksMatchingEventName } from 'src/engine/metadata-modules/webhook/utils/find-webhooks-matching-event-name.util';
import {
  DispatchRecordEventTriggersJob,
  type DispatchRecordEventTriggersJobData,
} from 'src/engine/core-modules/trigger/jobs/dispatch-record-event-triggers.job';
import {
  findTriggerTargetTypesListeningToRecordEvent,
  TRIGGER_TARGET_TYPES,
} from 'src/engine/core-modules/trigger/utils/find-trigger-target-types-listening-to-record-event.util';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { findLegacyTriggerTargetTypesListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/find-legacy-trigger-target-types-listening-to-record-event.util';
import { getRecordEventToMatch } from 'src/engine/core-modules/trigger/utils/get-record-event-to-match.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { ObjectRecordEventPublisher } from 'src/engine/subscriptions/object-record-event/object-record-event-publisher';
import { UpsertTimelineActivityFromInternalEvent } from 'src/modules/timeline/jobs/upsert-timeline-activity-from-internal-event.job';
import { TimelineActivityRoutingPlanService } from 'src/modules/timeline/services/timeline-activity-routing-plan.service';

@Injectable()
export class EntityEventsToDbListener {
  private readonly logger = new Logger(EntityEventsToDbListener.name);

  constructor(
    @InjectMessageQueue(MessageQueue.entityEventsToDbQueue)
    private readonly entityEventsToDbQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.eventLogQueue)
    private readonly eventLogQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.webhookQueue)
    private readonly webhookQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.triggerQueue)
    private readonly triggerQueueService: MessageQueueService,
    private readonly objectRecordEventPublisher: ObjectRecordEventPublisher,
    private readonly timelineActivityRoutingPlanService: TimelineActivityRoutingPlanService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceEventSinkService: WorkspaceEventSinkService,
    private readonly triggerRowsReadinessService: TriggerRowsReadinessService,
  ) {}

  @OnDatabaseBatchEvent('*', DatabaseEventAction.CREATED)
  async handleCreate(batchEvent: WorkspaceEventBatch<ObjectRecordCreateEvent>) {
    return this.handleEvent(batchEvent, DatabaseEventAction.CREATED);
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.UPDATED)
  async handleUpdate(batchEvent: WorkspaceEventBatch<ObjectRecordUpdateEvent>) {
    return this.handleEvent(batchEvent, DatabaseEventAction.UPDATED);
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.DELETED)
  async handleDelete(batchEvent: WorkspaceEventBatch<ObjectRecordDeleteEvent>) {
    return this.handleEvent(batchEvent, DatabaseEventAction.DELETED);
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.RESTORED)
  async handleRestore(
    batchEvent: WorkspaceEventBatch<ObjectRecordRestoreEvent>,
  ) {
    return this.handleEvent(batchEvent, DatabaseEventAction.RESTORED);
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.DESTROYED)
  async handleDestroy(
    batchEvent: WorkspaceEventBatch<ObjectRecordDestroyEvent>,
  ) {
    return this.handleEvent(batchEvent, DatabaseEventAction.DESTROYED);
  }

  // An upsert comes next to its created or updated event, so only triggers, which can watch it alone, consume it
  @OnDatabaseBatchEvent('*', DatabaseEventAction.UPSERTED)
  async handleUpsert(batchEvent: WorkspaceEventBatch<ObjectRecordUpsertEvent>) {
    if (
      batchEvent.objectMetadata.universalIdentifier ===
      STANDARD_OBJECTS.timelineActivity.universalIdentifier
    ) {
      return;
    }

    await this.enqueueTriggerDispatchJobsOfListeningTargets(batchEvent);
  }

  private async handleEvent<T extends ObjectRecordEvent>(
    batchEvent: WorkspaceEventBatch<T>,
    action: DatabaseEventAction,
  ) {
    if (
      batchEvent.objectMetadata.universalIdentifier ===
      STANDARD_OBJECTS.timelineActivity.universalIdentifier
    ) {
      await this.objectRecordEventPublisher.publish(batchEvent);

      return;
    }

    const isAuditLogBatchEvent = batchEvent.objectMetadata?.isAuditLogged;
    const shouldCreateTimelineActivity =
      action !== DatabaseEventAction.DESTROYED &&
      (await this.timelineActivityRoutingPlanService.shouldProcessEvent({
        flatObjectMetadata: batchEvent.objectMetadata,
        workspaceId: batchEvent.workspaceId,
      }));

    const batchEventForWebhook = {
      ...batchEvent,
      objectMetadata: {
        id: batchEvent.objectMetadata.id,
        nameSingular: batchEvent.objectMetadata.nameSingular,
      },
    };

    const promises: Promise<unknown>[] = [
      this.objectRecordEventPublisher.publish(batchEvent),
      this.enqueueWebhookJobsIfAnyWebhookMatches(batchEventForWebhook),
      this.enqueueTriggerDispatchJobsOfListeningTargets(batchEvent),
    ];

    if (shouldCreateTimelineActivity) {
      promises.push(
        this.entityEventsToDbQueueService.add<
          WorkspaceEventBatch<ObjectRecordNonDestructiveEvent>
        >(
          UpsertTimelineActivityFromInternalEvent.name,
          batchEvent as WorkspaceEventBatch<ObjectRecordNonDestructiveEvent>,
          {
            retryLimit: 1,
            workspaceId: batchEvent.workspaceId,
            isWorkspaceJob: true,
          },
        ),
      );
    }

    if (isAuditLogBatchEvent && this.workspaceEventSinkService.isEnabled()) {
      promises.push(
        this.eventLogQueueService.add<WorkspaceEventBatch<T>>(
          CreateEventLogFromInternalEvent.name,
          batchEvent,
          {
            retryLimit: 1,
            workspaceId: batchEvent.workspaceId,
            isWorkspaceJob: true,
          },
        ),
      );
    }

    await Promise.all(promises);
  }

  private async enqueueWebhookJobsIfAnyWebhookMatches<
    T extends ObjectRecordEvent,
  >(batchEventForWebhook: WorkspaceEventBatchForWebhook<T>) {
    const hasMatchingWebhook = await this.workspaceCacheService
      .getOrRecompute(batchEventForWebhook.workspaceId, ['flatWebhookMaps'])
      .then(
        ({ flatWebhookMaps }) =>
          findWebhooksMatchingEventName({
            flatWebhookMaps,
            eventName: batchEventForWebhook.name,
          }).length > 0,
      )
      .catch(() => true);

    if (!hasMatchingWebhook) {
      return;
    }

    await this.webhookQueueService.add<WorkspaceEventBatchForWebhook<T>>(
      CallWebhookJobsJob.name,
      batchEventForWebhook,
      {
        retryLimit: 3,
        workspaceId: batchEventForWebhook.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  // Targets are not read here: the job drops a trigger whose function, agent or workflow cannot run
  private async enqueueTriggerDispatchJobsOfListeningTargets<
    T extends ObjectRecordEvent,
  >(batchEvent: WorkspaceEventBatch<T>) {
    const targetTypes = await this.findTriggerTargetTypesListeningTo(
      batchEvent,
    ).catch((error: unknown) => {
      // A failed read must not drop a firing: the job reads the triggers again and matches them itself
      this.logger.error(
        `Failed to read the triggers listening to ${batchEvent.name} in workspace ${batchEvent.workspaceId}, dispatching to every target: ${error}`,
        error instanceof Error ? error.stack : undefined,
      );

      return TRIGGER_TARGET_TYPES;
    });

    // One job per target: the retry of a target that failed must not start the runs of the others again
    await Promise.all(
      targetTypes.map((targetType) =>
        this.triggerQueueService.add<DispatchRecordEventTriggersJobData>(
          DispatchRecordEventTriggersJob.name,
          { workspaceEventBatch: batchEvent, targetTypes: [targetType] },
          {
            retryLimit: 3,
            workspaceId: batchEvent.workspaceId,
            isWorkspaceJob: true,
          },
        ),
      ),
    );
  }

  private async findTriggerTargetTypesListeningTo<T extends ObjectRecordEvent>(
    batchEvent: WorkspaceEventBatch<T>,
  ): Promise<TriggerTargetType[]> {
    const { workspaceId } = batchEvent;
    const { flatTriggerMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatTriggerMaps'],
    );
    const targetTypesListeningInTriggerRows =
      findTriggerTargetTypesListeningToRecordEvent({
        flatTriggerMaps,
        recordEvent: getRecordEventToMatch(batchEvent),
      });

    // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
    const targetTypesReadFromLegacyStores =
      await this.triggerRowsReadinessService.findTargetTypesWithoutReadyTriggerRows();

    if (targetTypesReadFromLegacyStores.length === 0) {
      return targetTypesListeningInTriggerRows;
    }

    const legacyStores = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      [
        'flatLogicFunctionMaps',
        'flatAgentMaps',
        'workflowAutomatedTriggerMaps',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ],
    );
    const targetTypesListeningInLegacyStores =
      findLegacyTriggerTargetTypesListeningToRecordEvent({
        ...legacyStores,
        targetTypes: targetTypesReadFromLegacyStores,
        workspaceEventBatch: batchEvent,
      });

    const listeningTargetTypes = new Set<TriggerTargetType>([
      ...targetTypesListeningInTriggerRows.filter(
        (targetType) =>
          !targetTypesReadFromLegacyStores.some(
            (legacyTargetType) => legacyTargetType === targetType,
          ),
      ),
      ...targetTypesListeningInLegacyStores,
    ]);

    return TRIGGER_TARGET_TYPES.filter((targetType) =>
      listeningTargetTypes.has(targetType),
    );
  }
}
