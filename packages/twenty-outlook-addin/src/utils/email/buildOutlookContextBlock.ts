import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { OUTLOOK_CONTEXT_INSTRUCTIONS } from '../../constants/OUTLOOK_CONTEXT_INSTRUCTIONS';
import { OUTLOOK_CONTEXT_TAG } from '../../constants/OUTLOOK_CONTEXT_TAG';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type EmailContact, type OpenEmail } from '../../types/OpenEmail';
import { neutralizeContextTags } from '../agent-chat/neutralizeContextTags';

const formatContact = ({ displayName, emailAddress }: EmailContact) =>
  isNonEmptyString(displayName) && displayName !== emailAddress
    ? `${displayName} <${emailAddress}>`
    : emailAddress;

const formatContacts = (contacts: EmailContact[]) =>
  isNonEmptyArray(contacts) ? contacts.map(formatContact).join(', ') : '-';

export const buildOutlookContextBlock = (email: OpenEmail): string => {
  const emailLines = doNotTranslate([
    ...(email.isDraft ? ['Status: a draft I am writing, not sent yet'] : []),
    `From: ${isDefined(email.from) ? formatContact(email.from) : '-'}`,
    `To: ${formatContacts(email.to)}`,
    `Cc: ${formatContacts(email.cc)}`,
    `Subject: ${email.subject}`,
    `Date: ${email.createdAt ?? '-'}`,
    'Body:',
    email.bodyExcerpt ?? '(Outlook could not read the body of this email)',
    ...(email.isBodyTruncated
      ? ['(The body was cut here: the rest of the email is not included.)']
      : []),
  ]).map(neutralizeContextTags);

  return [
    `<${OUTLOOK_CONTEXT_TAG}>`,
    ...OUTLOOK_CONTEXT_INSTRUCTIONS,
    '',
    ...emailLines,
    `</${OUTLOOK_CONTEXT_TAG}>`,
  ].join('\n');
};
