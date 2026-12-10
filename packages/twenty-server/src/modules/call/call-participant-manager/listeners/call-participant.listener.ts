import { Injectable } from '@nestjs/common';

import { type ObjectRecordCreateEvent } from 'twenty-shared/database-events';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import {
  CallParticipantMatchParticipantJob,
  type CallParticipantMatchParticipantJobData,
} from 'src/modules/call/call-participant-manager/jobs/call-participant-match-participant.job';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';

@Injectable()
export class CallParticipantListener {
  constructor(
    @InjectMessageQueue(MessageQueue.messagingQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  @OnDatabaseBatchEvent('callParticipant', DatabaseEventAction.CREATED)
  async handleCreatedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordCreateEvent<CallParticipantWorkspaceEntity>
    >,
  ) {
    // a member-only participant gives its call nothing to match or target
    const callIds = payload.events
      .map(({ properties }) => properties.after)
      .filter(
        (participant) =>
          isDefined(participant.personId) ||
          !isDefined(participant.workspaceMemberId),
      )
      .map((participant) => participant.callId);

    if (!isNonEmptyArray(callIds)) {
      return;
    }

    await this.messageQueueService.add<CallParticipantMatchParticipantJobData>(
      CallParticipantMatchParticipantJob.name,
      { workspaceId: payload.workspaceId, callIds: [...new Set(callIds)] },
      { workspaceId: payload.workspaceId, isWorkspaceJob: true },
    );
  }
}
