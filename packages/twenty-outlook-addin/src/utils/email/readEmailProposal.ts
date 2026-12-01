import { isNonEmptyString, isString } from '@sniptt/guards';
import { isPlainObject, parseEmailAddressList } from 'twenty-shared/utils';

import { type EmailProposal } from '../../types/EmailProposal';
import { getEmailBodyHtml } from './getEmailBodyHtml';

const readAddresses = (value: unknown): string[] =>
  isString(value)
    ? parseEmailAddressList(value.replace(/\r?\n/g, ','))
        .map(({ address }) => address)
        .filter(isNonEmptyString)
    : [];

// Reads send_email and draft_email arguments, which share one schema
export const readEmailProposal = (
  proposalArguments: Record<string, unknown>,
): EmailProposal => {
  const recipients = isPlainObject(proposalArguments.recipients)
    ? proposalArguments.recipients
    : {};

  return {
    to: readAddresses(recipients.to),
    cc: readAddresses(recipients.cc),
    bcc: readAddresses(recipients.bcc),
    subject: isString(proposalArguments.subject)
      ? proposalArguments.subject
      : '',
    htmlBody: getEmailBodyHtml(proposalArguments.body),
    inReplyTo: isNonEmptyString(proposalArguments.inReplyTo)
      ? proposalArguments.inReplyTo
      : null,
  };
};
