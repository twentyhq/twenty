import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { END_INBOX_CHANNEL_SNOOZE_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-channel-snooze-job-name.constant';
import { type EndInboxChannelSnoozeJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/end-inbox-channel-snooze-job.types';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';

@Processor(MessageQueue.delayedJobsQueue)
export class EndInboxChannelSnoozeJob {
  constructor(private readonly triageService: InboxThreadTriageService) {}

  @Process(END_INBOX_CHANNEL_SNOOZE_JOB_NAME)
  async handle(data: EndInboxChannelSnoozeJobData): Promise<void> {
    await this.triageService.endChannelSnooze(data);
  }
}
