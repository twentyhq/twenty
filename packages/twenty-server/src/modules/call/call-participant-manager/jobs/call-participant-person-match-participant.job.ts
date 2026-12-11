import { Scope } from '@nestjs/common';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';

export type CallParticipantPersonMatchParticipantJobData = {
  workspaceId: string;
  handles: string[];
  changedPersonIds: string[];
};

@Processor({
  queueName: MessageQueue.messagingQueue,
  scope: Scope.REQUEST,
})
export class CallParticipantPersonMatchParticipantJob {
  constructor(
    private readonly callParticipantMatchingService: CallParticipantMatchingService,
  ) {}

  @Process(CallParticipantPersonMatchParticipantJob.name)
  async handle(
    data: CallParticipantPersonMatchParticipantJobData,
  ): Promise<void> {
    await this.callParticipantMatchingService.matchCallParticipantsForChangedPeople(
      data,
    );
  }
}
