import { Injectable } from '@nestjs/common';

import { EmailOperation } from 'twenty-shared/types';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { ComposeEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/compose-email-tool';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';
import { type ComposedEmail } from 'src/engine/core-modules/tool/tools/email-tool/types/composed-email.type';
import { getMissingDraftEmailScopes } from 'src/engine/core-modules/tool/tools/email-tool/utils/get-missing-draft-email-scopes.util';
import { MessagingMessageOutboundService } from 'src/modules/messaging/message-outbound-manager/services/messaging-message-outbound.service';

@Injectable()
export class DraftEmailTool extends ComposeEmailTool {
  description =
    'Create a draft email using a connected account. The email will be saved as a draft, not sent.';

  protected readonly operation = EmailOperation.DRAFT;
  protected readonly successMessage = 'Draft created successfully for';
  protected readonly failureMessage = 'Failed to create draft';
  protected readonly insufficientPermissionsError =
    'The connected email account does not have permission to create drafts.';

  constructor(
    emailComposerService: EmailComposerService,
    private readonly messageOutboundService: MessagingMessageOutboundService,
    i18nService: I18nService,
  ) {
    super(emailComposerService, i18nService);
  }

  protected override canDeliver({ connectedAccount }: ComposedEmail): boolean {
    return getMissingDraftEmailScopes(connectedAccount).length === 0;
  }

  protected async deliver(
    data: ComposedEmail,
  ): Promise<Record<string, unknown>> {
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

    return {};
  }
}
