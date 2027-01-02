import { Injectable } from '@nestjs/common';

import { EmailOperation } from 'twenty-shared/types';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { ComposeEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/compose-email-tool';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { type ComposedEmail } from 'src/engine/core-modules/tool/tools/email-tool/types/composed-email.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { SendEmailService } from 'src/modules/messaging/message-outbound-manager/services/send-email.service';

@Injectable()
export class SendEmailTool extends ComposeEmailTool {
  description =
    'Send an email using a connected account. Requires SEND_EMAIL_TOOL permission.';

  protected readonly operation = EmailOperation.SEND;
  protected readonly successMessage = 'Email sent successfully to';
  protected readonly failureMessage = 'Failed to send email';
  protected readonly insufficientPermissionsError =
    'The connected email account does not have permission to send emails.';

  constructor(
    emailComposerService: EmailComposerService,
    private readonly sendEmailService: SendEmailService,
    i18nService: I18nService,
  ) {
    super(emailComposerService, i18nService);
  }

  protected async deliver(
    data: ComposedEmail,
    context: ToolExecutionContext,
  ): Promise<Record<string, unknown>> {
    const sendResult = await this.sendEmailService.sendComposedEmail(data);

    const persistedMessage = data.shouldPersistMessage
      ? await this.sendEmailService.persistSentMessage({
          sendResult,
          data,
          workspaceId: context.workspaceId,
          createdBy: context.actorMetadata,
        })
      : undefined;

    return {
      headerMessageId: sendResult.headerMessageId,
      threadExternalId: sendResult.threadExternalId,
      messageId: persistedMessage?.messageId,
      messageThreadId: persistedMessage?.messageThreadId,
    };
  }
}
