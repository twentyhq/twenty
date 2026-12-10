import { Scope } from '@nestjs/common';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CALL_PARTICIPANT_PERSON_HANDLE_FIELD } from 'src/modules/call/call-participant-manager/constants/call-participant-person-handle-field.constant';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';

export type CallParticipantMatchParticipantJobData =
  | { workspaceId: string; callIds: string[] }
  | {
      workspaceId: string;
      changedPersonHandles: { handles: string[]; changedPersonIds: string[] };
    };

@Processor({
  queueName: MessageQueue.messagingQueue,
  scope: Scope.REQUEST,
})
export class CallParticipantMatchParticipantJob {
  constructor(
    private readonly callParticipantMatchingService: CallParticipantMatchingService,
    private readonly matchParticipantService: MatchParticipantService<CallParticipantWorkspaceEntity>,
  ) {}

  @Process(CallParticipantMatchParticipantJob.name)
  async handle(data: CallParticipantMatchParticipantJobData): Promise<void> {
    if ('callIds' in data) {
      await this.callParticipantMatchingService.matchCallParticipants(data);

      return;
    }

    await this.matchParticipantService.matchParticipantsForPersonHandles({
      ...data.changedPersonHandles,
      objectMetadataName: 'callParticipant',
      personHandleField: CALL_PARTICIPANT_PERSON_HANDLE_FIELD,
      workspaceId: data.workspaceId,
    });
  }
}
