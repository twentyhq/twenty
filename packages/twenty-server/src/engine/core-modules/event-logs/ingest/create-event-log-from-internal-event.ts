import { Logger } from '@nestjs/common';

import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { isDefined } from 'twenty-shared/utils';

import { isTransientClickHouseNetworkError } from 'src/database/clickhouse/utils/is-transient-clickhouse-network-error.util';
import { WorkspaceEventSinkService } from 'src/engine/core-modules/event-logs/ingest/workspace-event-sink.service';
import { type WorkspaceEventEnvelope } from 'src/engine/core-modules/event-logs/types/workspace-event-envelope.type';
import {
  buildObjectEventEnvelope,
  computeEventContextFields,
} from 'src/engine/core-modules/event-logs/emit/build-event-envelope';
import { type TrackEventName } from 'src/engine/core-modules/event-logs/emit/events.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

const MAX_TRANSIENT_ERROR_RETRIES = 1;

export type CreateEventLogFromInternalEventData =
  WorkspaceEventBatch<ObjectRecordEvent> & {
    transientErrorRetryCount?: number;
  };

const OBJECT_EVENT_BY_SUFFIX = {
  '.created': 'recordCreated',
  '.updated': 'recordUpdated',
  '.deleted': 'recordDeleted',
  '.upserted': 'recordUpserted',
  '.restored': 'recordRestored',
  '.destroyed': 'recordDestroyed',
} as const;

@Processor(MessageQueue.eventLogQueue)
export class CreateEventLogFromInternalEvent {
  private readonly logger = new Logger(CreateEventLogFromInternalEvent.name);

  constructor(
    private readonly workspaceEventSinkService: WorkspaceEventSinkService,
    @InjectMessageQueue(MessageQueue.eventLogQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  @Process(CreateEventLogFromInternalEvent.name)
  async handle(batch: CreateEventLogFromInternalEventData): Promise<void> {
    if (!this.workspaceEventSinkService.isEnabled()) {
      return;
    }

    const envelopes = this.toEnvelopes(batch);

    if (envelopes.length === 0) {
      return;
    }

    try {
      await this.workspaceEventSinkService.ingest(envelopes);
    } catch (error) {
      if (!isTransientClickHouseNetworkError(error)) {
        throw error;
      }

      await this.handleTransientError(batch, envelopes.length, error);
    }
  }

  private async handleTransientError(
    batch: CreateEventLogFromInternalEventData,
    envelopeCount: number,
    error: Error,
  ): Promise<void> {
    const transientErrorRetryCount = batch.transientErrorRetryCount ?? 0;

    if (transientErrorRetryCount >= MAX_TRANSIENT_ERROR_RETRIES) {
      this.logger.warn(
        `Dropping ${envelopeCount} event log envelope(s) for workspace ${batch.workspaceId} after ${transientErrorRetryCount + 1} transient ClickHouse network errors: ${error.message}`,
      );

      return;
    }

    this.logger.warn(
      `Requeuing ${envelopeCount} event log envelope(s) for workspace ${batch.workspaceId} after a transient ClickHouse network error: ${error.message}`,
    );

    await this.messageQueueService.add<CreateEventLogFromInternalEventData>(
      CreateEventLogFromInternalEvent.name,
      { ...batch, transientErrorRetryCount: transientErrorRetryCount + 1 },
      {
        workspaceId: batch.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  private toEnvelopes(
    batch: WorkspaceEventBatch<ObjectRecordEvent>,
  ): WorkspaceEventEnvelope[] {
    const suffix = (
      Object.keys(
        OBJECT_EVENT_BY_SUFFIX,
      ) as (keyof typeof OBJECT_EVENT_BY_SUFFIX)[]
    ).find((candidate) => batch.name.endsWith(candidate));

    if (!isDefined(suffix)) {
      return [];
    }

    const event = OBJECT_EVENT_BY_SUFFIX[suffix];

    return batch.events.map((eventData) =>
      buildObjectEventEnvelope(
        computeEventContextFields({
          workspaceId: batch.workspaceId,
          userId: eventData.userId,
        }),
        event,
        this.objectProperties({ batch, eventData, event }),
      ),
    );
  }

  private objectProperties({
    batch,
    eventData,
    event,
  }: {
    batch: WorkspaceEventBatch<ObjectRecordEvent>;
    eventData: ObjectRecordEvent;
    event: TrackEventName;
  }) {
    return {
      ...(event === 'recordDestroyed' ? {} : eventData.properties),
      eventId: eventData.eventId,
      recordId: eventData.recordId,
      objectMetadataId: batch.objectMetadata.id,
    };
  }
}
