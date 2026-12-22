import { EmailOperation } from 'twenty-shared/types';
import { convertEmailBodyInputToEmailDocument } from 'twenty-shared/utils';
import { Injectable, Logger } from '@nestjs/common';

import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { EmailToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/email-tool.schema';
import { EmailToolException } from 'src/engine/core-modules/tool/tools/email-tool/exceptions/email-tool.exception';
import { getMissingDraftEmailScopes } from 'src/engine/core-modules/tool/tools/email-tool/utils/get-missing-draft-email-scopes.util';
import { isInsufficientPermissionsError } from 'src/engine/core-modules/tool/tools/email-tool/utils/is-insufficient-permissions-error.util';
import { type ComposedEmail } from 'src/engine/core-modules/tool/tools/email-tool/types/composed-email.type';
import { type EmailComposerResult } from 'src/engine/core-modules/tool/tools/email-tool/types/email-composer-result.type';
import { type EmailToolInput } from 'src/engine/core-modules/tool/tools/email-tool/types/email-tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { MessagingMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/services/messaging-message-outbound.service';

@Injectable()
export class DraftEmailTool implements Tool {
  private readonly logger = new Logger(DraftEmailTool.name);

  description =
    'Create a draft email using a connected account. The email will be saved as a draft, not sent.';
  inputSchema = EmailToolInputZodSchema;
  isOpenWorld = true;

  constructor(
    private readonly emailComposerService: EmailComposerService,
    private readonly messageOutboundService: MessagingMessageOutboundService,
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

      return await this.createDraftFromComposerResult(result);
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

      return await this.createDraftFromComposerResult(result);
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
      operation: EmailOperation.DRAFT,
    };
  }

  private async createDraftFromComposerResult(
    result: EmailComposerResult,
  ): Promise<ToolOutput> {
    if (!result.success) {
      const errorMessage = this.i18nService
        .getI18nInstance(SOURCE_LOCALE)
        ._(result.error);

      return { success: false, message: errorMessage, error: errorMessage };
    }

    const { data } = result;

    const missingDraftScopes = getMissingDraftEmailScopes(
      data.connectedAccount,
    );

    if (missingDraftScopes.length > 0) {
      return {
        success: false,
        message: 'Failed to create draft due to insufficient permissions',
        error:
          'The connected email account does not have permission to create drafts.',
      };
    }

    await this.createDraft(data);

    this.logger.log(
      `Draft created successfully for ${data.toRecipientsDisplay}${data.attachments.length > 0 ? ` with ${data.attachments.length} attachments` : ''}`,
    );

    return {
      success: true,
      message: `Draft created successfully for ${data.toRecipientsDisplay}`,
      result: {
        recipients: data.recipients.to,
        ccRecipients: data.recipients.cc,
        bccRecipients: data.recipients.bcc,
        subject: data.sanitizedSubject,
        sanitizedHtmlBody: data.sanitizedHtmlBody,
        plainTextBody: data.plainTextBody,
        connectedAccountId: data.connectedAccount.id,
        attachmentCount: data.attachments.length,
      },
    };
  }

  private buildFailureOutput(error: unknown): ToolOutput {
    if (error instanceof EmailToolException) {
      return {
        success: false,
        message: 'Failed to create draft',
        error: error.message,
      };
    }

    this.logger.error(`Failed to create draft: ${error}`);

    if (isInsufficientPermissionsError(error)) {
      return {
        success: false,
        message: 'Failed to create draft due to insufficient permissions',
        error:
          'The connected email account does not have permission to create drafts.',
      };
    }

    return {
      success: false,
      message: 'Failed to create draft',
      error: error instanceof Error ? error.message : 'Failed to create draft',
    };
  }

  private async createDraft(data: ComposedEmail): Promise<void> {
    await this.messageOutboundService.createDraft(
      {
        fromHandle: data.fromHandle,
        to: data.recipients.to,
        cc: data.recipients.cc.length > 0 ? data.recipients.cc : undefined,
        bcc: data.recipients.bcc.length > 0 ? data.recipients.bcc : undefined,
        subject: data.sanitizedSubject,
        body: data.plainTextBody,
        html: data.sanitizedHtmlBody,
        attachments: data.attachments,
        inReplyTo: data.inReplyTo,
        threadExternalId: data.threadExternalId,
        references: data.references,
      },
      data.connectedAccount,
    );
  }
}
