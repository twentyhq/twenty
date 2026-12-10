import { Scope } from '@nestjs/common';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';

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
  ) {}

  @Process(CallParticipantMatchParticipantJob.name)
  async handle(data: CallParticipantMatchParticipantJobData): Promise<void> {
    if ('callIds' in data) {
      await this.callParticipantMatchingService.matchCallParticipants(data);

      return;
    }

    await this.callParticipantMatchingService.matchCallParticipantsForPersonHandles(
      { ...data.changedPersonHandles, workspaceId: data.workspaceId },
    );
  }
}
