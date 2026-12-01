import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type EmailProposal } from '../../types/EmailProposal';
import { getOpenMessageItem } from './getOpenMessageItem';

const NEW_MESSAGE_FORM_REQUIREMENT = doNotTranslate({
  set: 'Mailbox',
  version: '1.6',
});

const normalizeMessageId = (messageId: string) =>
  messageId.trim().replace(/^<|>$/g, '').toLowerCase();

export const canOpenEmailProposalInOutlook = (): boolean =>
  isDefined(Office.context?.mailbox) &&
  Office.context.requirements.isSetSupported(
    NEW_MESSAGE_FORM_REQUIREMENT.set,
    NEW_MESSAGE_FORM_REQUIREMENT.version,
  );

// A reply to the open email opens as Outlook's own reply, which keeps the thread and its recipients
export const openEmailProposalInOutlook = (proposal: EmailProposal) => {
  const openEmail = getOpenMessageItem();
  const isReplyToOpenEmail =
    isDefined(openEmail) &&
    isDefined(proposal.inReplyTo) &&
    normalizeMessageId(openEmail.internetMessageId) ===
      normalizeMessageId(proposal.inReplyTo);

  if (isReplyToOpenEmail) {
    openEmail.displayReplyForm(proposal.htmlBody);

    return;
  }

  Office.context.mailbox.displayNewMessageForm({
    toRecipients: proposal.to,
    ccRecipients: proposal.cc,
    bccRecipients: proposal.bcc,
    subject: proposal.subject,
    htmlBody: proposal.htmlBody,
  });
};
