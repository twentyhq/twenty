import { Command, CommandRunner } from 'nest-commander';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CronTriggerCronJob } from 'src/engine/core-modules/trigger/crons/cron-trigger.cron.job';
import { TRIGGER_CRON_PATTERN } from 'src/engine/core-modules/trigger/crons/trigger-cron-pattern.constant';

@Command({
  name: 'cron:trigger:start-cron-trigger',
  description: 'Starts a cron job to trigger cron triggered logic functions',
})
export class CronTriggerCronCommand extends CommandRunner {
  constructor(
    @InjectMessageQueue(MessageQueue.cronQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {
    super();
  }

  async run(): Promise<void> {
    await this.messageQueueService.addCron<undefined>({
      jobName: CronTriggerCronJob.name,
      data: undefined,
      options: {
        repeat: {
          pattern: TRIGGER_CRON_PATTERN,
        },
      },
    });
  }
}
