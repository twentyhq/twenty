import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type EmailProposal } from '../../types/EmailProposal';
import { getComposeMessageItem } from './getComposeMessageItem';
import { getOpenMessageItem } from './getOpenMessageItem';

const NEW_MESSAGE_FORM_REQUIREMENT = doNotTranslate({
  set: 'Mailbox',
  version: '1.6',
});

const normalizeMessageId = (messageId: string) =>
  messageId.trim().replace(/^<|>$/g, '').toLowerCase();

// An open draft takes the email in directly, which needs no newer requirement set
export const canOpenEmailProposalInOutlook = (): boolean =>
  isDefined(getComposeMessageItem()) ||
  (isDefined(Office.context?.mailbox) &&
    Office.context.requirements.isSetSupported(
      NEW_MESSAGE_FORM_REQUIREMENT.set,
      NEW_MESSAGE_FORM_REQUIREMENT.version,
    ));

// Outlook's own reply keeps the thread, but it addresses the sender, so it is used only when that is the proposal too
const isPlainReplyToOpenEmail = ({
  proposal,
  openEmail,
}: {
  proposal: EmailProposal;
  openEmail: Office.MessageRead;
}) =>
  isDefined(proposal.inReplyTo) &&
  normalizeMessageId(openEmail.internetMessageId) ===
    normalizeMessageId(proposal.inReplyTo) &&
  proposal.to.length === 1 &&
  proposal.to[0].toLowerCase() ===
    openEmail.from?.emailAddress?.toLowerCase() &&
  proposal.cc.length === 0 &&
  proposal.bcc.length === 0;

export const openEmailProposalInOutlook = (proposal: EmailProposal) => {
  const openEmail = getOpenMessageItem();

  if (
    isDefined(openEmail) &&
    isPlainReplyToOpenEmail({ proposal, openEmail })
  ) {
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
