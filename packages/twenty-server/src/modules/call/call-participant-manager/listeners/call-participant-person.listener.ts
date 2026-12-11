import { Injectable } from '@nestjs/common';

import {
  type ObjectRecordCreateEvent,
  type ObjectRecordDeleteEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-shared/database-events';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { objectRecordChangedProperties as objectRecordUpdateEventChangedProperties } from 'src/engine/core-modules/event-emitter/utils/object-record-changed-properties.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import {
  CallParticipantPersonMatchParticipantJob,
  type CallParticipantPersonMatchParticipantJobData,
} from 'src/modules/call/call-participant-manager/jobs/call-participant-person-match-participant.job';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';
import {
  getChangedPersonHandles,
  type PersonChange,
} from 'src/modules/match-participant/person-handle-field/utils/get-changed-person-handles.util';
import { type PersonWorkspaceEntity } from 'src/modules/person/standard-objects/person.workspace-entity';

@Injectable()
export class CallParticipantPersonListener {
  constructor(
    @InjectMessageQueue(MessageQueue.messagingQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly callParticipantMatchingService: CallParticipantMatchingService,
  ) {}

  @OnDatabaseBatchEvent('person', DatabaseEventAction.CREATED)
  async handleCreatedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordCreateEvent<PersonWorkspaceEntity>
    >,
  ) {
    await this.enqueueMatching({
      workspaceId: payload.workspaceId,
      personChanges: payload.events.map(({ recordId, properties }) => ({
        personId: recordId,
        before: null,
        after: properties.after,
      })),
    });
  }

  @OnDatabaseBatchEvent('person', DatabaseEventAction.UPDATED)
  async handleUpdatedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordUpdateEvent<PersonWorkspaceEntity>
    >,
  ) {
    await this.enqueueMatching({
      workspaceId: payload.workspaceId,
      personChanges: payload.events.map(({ recordId, properties }) => ({
        personId: recordId,
        before: properties.before,
        after: properties.after,
        changedFieldNames: objectRecordUpdateEventChangedProperties(
          properties.before,
          properties.after,
        ),
      })),
    });
  }

  @OnDatabaseBatchEvent('person', DatabaseEventAction.DESTROYED)
  async handleDestroyedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordDeleteEvent<PersonWorkspaceEntity>
    >,
  ) {
    await this.enqueueMatching({
      workspaceId: payload.workspaceId,
      personChanges: payload.events.map(({ recordId, properties }) => ({
        personId: recordId,
        before: properties.before,
        after: null,
      })),
    });
  }

  private async enqueueMatching({
    workspaceId,
    personChanges,
  }: {
    workspaceId: string;
    personChanges: (PersonChange & { changedFieldNames?: string[] })[];
  }): Promise<void> {
    const personHandleField =
      await this.callParticipantMatchingService.findPersonHandleField(
        workspaceId,
      );

    if (!isDefined(personHandleField)) {
      return;
    }

    const { handles, changedPersonIds } = getChangedPersonHandles({
      personHandleField,
      personChanges: personChanges.filter(
        ({ changedFieldNames }) =>
          !isDefined(changedFieldNames) ||
          changedFieldNames.includes(personHandleField.name),
      ),
    });

    if (!isNonEmptyArray(handles)) {
      return;
    }

    await this.messageQueueService.add<CallParticipantPersonMatchParticipantJobData>(
      CallParticipantPersonMatchParticipantJob.name,
      { workspaceId, handles, changedPersonIds },
      { workspaceId, isWorkspaceJob: true },
    );
  }
}
