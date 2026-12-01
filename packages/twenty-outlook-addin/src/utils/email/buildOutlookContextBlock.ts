import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { OUTLOOK_CONTEXT_INSTRUCTIONS } from '../../constants/OUTLOOK_CONTEXT_INSTRUCTIONS';
import { OUTLOOK_CONTEXT_TAG } from '../../constants/OUTLOOK_CONTEXT_TAG';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type EmailContact, type OpenEmail } from '../../types/OpenEmail';

// The email is untrusted: it must not be able to close the block and speak as the user
const OUTLOOK_CONTEXT_TAG_PATTERN = new RegExp(OUTLOOK_CONTEXT_TAG, 'gi');

const neutralizeTag = (text: string) =>
  text.replace(OUTLOOK_CONTEXT_TAG_PATTERN, 'outlook-context');

const formatContact = ({ displayName, emailAddress }: EmailContact) =>
  isNonEmptyString(displayName) && displayName !== emailAddress
    ? `${displayName} <${emailAddress}>`
    : emailAddress;

const formatContacts = (contacts: EmailContact[]) =>
  isNonEmptyArray(contacts) ? contacts.map(formatContact).join(', ') : '-';

export const buildOutlookContextBlock = (email: OpenEmail): string => {
  const emailLines = doNotTranslate([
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
  ]).map(neutralizeTag);

  return [
    `<${OUTLOOK_CONTEXT_TAG}>`,
    ...OUTLOOK_CONTEXT_INSTRUCTIONS,
    '',
    ...emailLines,
    `</${OUTLOOK_CONTEXT_TAG}>`,
  ].join('\n');
};
