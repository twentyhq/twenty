import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { END_INBOX_THREAD_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-thread-snooze-job-name.constant';
import { type EndInboxThreadSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-thread-snooze-job.types';
import { InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';

@Processor(MessageQueue.delayedJobsQueue)
export class EndInboxThreadSnoozeJob {
  constructor(
    private readonly participantService: InboxThreadParticipantService,
  ) {}

  @Process(END_INBOX_THREAD_SNOOZE_JOB_NAME)
  async handle(data: EndInboxThreadSnoozeJobData): Promise<void> {
    await this.participantService.endSnooze(data);
  }
}
