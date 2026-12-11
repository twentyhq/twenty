import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type SendMailOptions } from 'nodemailer';

import { isDefined } from 'twenty-shared/utils';

import { EMAIL_SEND_RETRY_BACKOFF } from 'src/engine/core-modules/email/constants/email-send-retry-backoff.constant';
import { EmailSenderJob } from 'src/engine/core-modules/email/email-sender.job';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class EmailService {
  constructor(
    @InjectMessageQueue(MessageQueue.emailQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async send(sendMailOptions: SendMailOptions): Promise<void> {
    const mailOptions: SendMailOptions = { ...sendMailOptions };
    const replyToAddress = this.twentyConfigService.get(
      'EMAIL_REPLY_TO_ADDRESS',
    );

    if (!isDefined(mailOptions.replyTo) && isNonEmptyString(replyToAddress)) {
      mailOptions.replyTo = replyToAddress;
    }

    await this.messageQueueService.add<SendMailOptions>(
      EmailSenderJob.name,
      mailOptions,
      { retryLimit: 3, backoff: EMAIL_SEND_RETRY_BACKOFF, isSystemJob: true },
    );
  }
}
