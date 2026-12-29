import { EmailOperation } from 'twenty-shared/types';
import { convertEmailBodyInputToEmailDocument } from 'twenty-shared/utils';
import { Injectable, Logger } from '@nestjs/common';

import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { EmailToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/email-tool.schema';
import { EmailToolException } from 'src/engine/core-modules/tool/tools/email-tool/exceptions/email-tool.exception';
import { isInsufficientPermissionsError } from 'src/engine/core-modules/tool/tools/email-tool/utils/is-insufficient-permissions-error.util';
import { type EmailComposerResult } from 'src/engine/core-modules/tool/tools/email-tool/types/email-composer-result.type';
import { type EmailToolInput } from 'src/engine/core-modules/tool/tools/email-tool/types/email-tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { SendEmailService } from 'src/modules/messaging/message-outbound-manager/services/send-email.service';

@Injectable()
export class SendEmailTool implements Tool {
  private readonly logger = new Logger(SendEmailTool.name);

  description =
    'Send an email using a connected account. Requires SEND_EMAIL_TOOL permission.';
  inputSchema = EmailToolInputZodSchema;
  isOpenWorld = true;

  constructor(
    private readonly emailComposerService: EmailComposerService,
    private readonly sendEmailService: SendEmailService,
    private readonly i18nService: I18nService,
  ) {}

  async execute(
    parameters: EmailToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    try {
      const result = await this.emailComposerService.composeEmail(
        this.buildComposeEmailArgs({ parameters, context }),
      );

      return await this.sendComposerResult({ result, context });
    } catch (error) {
      return this.buildFailureOutput(error);
    }
  }

  async executeWorkflowStep(
    parameters: EmailToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    try {
      const result =
        await this.emailComposerService.composeEmailForWorkflowStep(
          this.buildComposeEmailArgs({ parameters, context }),
        );

      return await this.sendComposerResult({ result, context });
    } catch (error) {
      return this.buildFailureOutput(error);
    }
  }

  private buildComposeEmailArgs({
    parameters,
    context,
  }: {
    parameters: EmailToolInput;
    context: ToolExecutionContext;
  }) {
    return {
      parameters: {
        ...parameters,
        body: convertEmailBodyInputToEmailDocument(parameters.body),
      },
      context,
      operation: EmailOperation.SEND,
    };
  }

  private async sendComposerResult({
    result,
    context,
  }: {
    result: EmailComposerResult;
    context: Pick<ToolExecutionContext, 'workspaceId' | 'actorMetadata'>;
  }): Promise<ToolOutput> {
    if (!result.success) {
      const errorMessage = this.i18nService
        .getI18nInstance(SOURCE_LOCALE)
        ._(result.error);

      return { success: false, message: errorMessage, error: errorMessage };
    }

    const { data } = result;

    const sendResult = await this.sendEmailService.sendComposedEmail(data);

    const persistedMessage = data.shouldPersistMessage
      ? await this.sendEmailService.persistSentMessage({
          sendResult,
          data,
          workspaceId: context.workspaceId,
          createdBy: context.actorMetadata,
        })
      : undefined;

    this.logger.log(
      `Email sent successfully to ${data.toRecipientsDisplay}${data.attachments.length > 0 ? ` with ${data.attachments.length} attachments` : ''}`,
    );

    return {
      success: true,
      message: `Email sent successfully to ${data.toRecipientsDisplay}`,
      result: {
        recipients: data.recipients.to,
        ccRecipients: data.recipients.cc,
        bccRecipients: data.recipients.bcc,
        subject: data.sanitizedSubject,
        sanitizedHtmlBody: data.sanitizedHtmlBody,
        plainTextBody: data.plainTextBody,
        connectedAccountId: data.connectedAccount.id,
        attachmentCount: data.attachments.length,
        headerMessageId: sendResult.headerMessageId,
        threadExternalId: sendResult.threadExternalId,
        messageId: persistedMessage?.messageId,
        messageThreadId: persistedMessage?.messageThreadId,
      },
    };
  }

  private buildFailureOutput(error: unknown): ToolOutput {
    if (error instanceof EmailToolException) {
      return {
        success: false,
        message: 'Failed to send email',
        error: error.message,
      };
    }

    this.logger.error(`Failed to send email: ${error}`);

    if (isInsufficientPermissionsError(error)) {
      return {
        success: false,
        message: 'Failed to send email due to insufficient permissions',
        error:
          'The connected email account does not have permission to send emails.',
      };
    }

    return {
      success: false,
      message: 'Failed to send email',
      error: error instanceof Error ? error.message : 'Failed to send email',
    };
  }
}
