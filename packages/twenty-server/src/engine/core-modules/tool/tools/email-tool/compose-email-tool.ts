import { Logger } from '@nestjs/common';

import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { type EmailOperation } from 'twenty-shared/types';
import { convertEmailBodyInputToEmailDocument } from 'twenty-shared/utils';

import { type I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { EmailToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/email-tool.schema';
import { EmailToolException } from 'src/engine/core-modules/tool/tools/email-tool/exceptions/email-tool.exception';
import { type ComposedEmail } from 'src/engine/core-modules/tool/tools/email-tool/types/composed-email.type';
import { type EmailComposerResult } from 'src/engine/core-modules/tool/tools/email-tool/types/email-composer-result.type';
import { type EmailToolInput } from 'src/engine/core-modules/tool/tools/email-tool/types/email-tool-input.type';
import { isInsufficientPermissionsError } from 'src/engine/core-modules/tool/tools/email-tool/utils/is-insufficient-permissions-error.util';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';

export abstract class ComposeEmailTool implements Tool {
  protected readonly logger = new Logger(this.constructor.name);

  abstract description: string;
  inputSchema = EmailToolInputZodSchema;
  isOpenWorld = true;

  protected abstract readonly operation: EmailOperation;
  protected abstract readonly successMessage: string;
  protected abstract readonly failureMessage: string;
  protected abstract readonly insufficientPermissionsError: string;

  constructor(
    private readonly emailComposerService: EmailComposerService,
    private readonly i18nService: I18nService,
  ) {}

  protected abstract deliver(
    email: ComposedEmail,
    context: ToolExecutionContext,
  ): Promise<Record<string, unknown>>;

  protected canDeliver(_email: ComposedEmail): boolean {
    return true;
  }

  async execute(
    parameters: EmailToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    return this.composeAndDeliver({
      parameters,
      context,
      compose: (args) => this.emailComposerService.composeEmail(args),
    });
  }

  async executeWorkflowStep(
    parameters: EmailToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    return this.composeAndDeliver({
      parameters,
      context,
      compose: (args) =>
        this.emailComposerService.composeEmailForWorkflowStep(args),
    });
  }

  private async composeAndDeliver({
    parameters,
    context,
    compose,
  }: {
    parameters: EmailToolInput;
    context: ToolExecutionContext;
    compose: (
      args: Parameters<EmailComposerService['composeEmail']>[0],
    ) => Promise<EmailComposerResult>;
  }): Promise<ToolOutput> {
    try {
      const composerResult = await compose({
        parameters: {
          ...parameters,
          body: convertEmailBodyInputToEmailDocument(parameters.body),
        },
        context,
        operation: this.operation,
      });

      if (!composerResult.success) {
        const errorMessage = this.i18nService
          .getI18nInstance(SOURCE_LOCALE)
          ._(composerResult.error);

        return { success: false, message: errorMessage, error: errorMessage };
      }

      const { data } = composerResult;

      if (!this.canDeliver(data)) {
        return this.buildInsufficientPermissionsOutput();
      }

      const deliveryResult = await this.deliver(data, context);
      const message = `${this.successMessage} ${data.toRecipientsDisplay}`;

      this.logger.log(
        `${message}${data.attachments.length > 0 ? ` with ${data.attachments.length} attachments` : ''}`,
      );

      return {
        success: true,
        message,
        result: {
          recipients: data.recipients.to,
          ccRecipients: data.recipients.cc,
          bccRecipients: data.recipients.bcc,
          subject: data.sanitizedSubject,
          sanitizedHtmlBody: data.sanitizedHtmlBody,
          plainTextBody: data.plainTextBody,
          connectedAccountId: data.connectedAccount.id,
          attachmentCount: data.attachments.length,
          ...deliveryResult,
        },
      };
    } catch (error) {
      return this.buildFailureOutput(error);
    }
  }

  private buildInsufficientPermissionsOutput(): ToolOutput {
    return {
      success: false,
      message: `${this.failureMessage} due to insufficient permissions`,
      error: this.insufficientPermissionsError,
    };
  }

  private buildFailureOutput(error: unknown): ToolOutput {
    if (error instanceof EmailToolException) {
      return {
        success: false,
        message: this.failureMessage,
        error: error.message,
      };
    }

    this.logger.error(`${this.failureMessage}: ${error}`);

    if (isInsufficientPermissionsError(error)) {
      return this.buildInsufficientPermissionsOutput();
    }

    return {
      success: false,
      message: this.failureMessage,
      error: error instanceof Error ? error.message : this.failureMessage,
    };
  }
}
