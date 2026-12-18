import { isNonEmptyString } from '@sniptt/guards';
import { getDomainFromEmail, isDefined } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type MessageHeader } from 'src/modules/messaging/message-import-manager/types/message.type';

const LIST_ID_BRACKETED_VALUE_PATTERN = /<([^>]+)>/;

const extractListIdentifier = (
  messageHeaders: MessageHeader[],
): string | undefined => {
  const listIdHeaderValue = messageHeaders.find(
    (header) => header.name.toLowerCase() === 'list-id',
  )?.value;

  if (!isNonEmptyString(listIdHeaderValue)) {
    return undefined;
  }

  const bracketedValue = listIdHeaderValue.match(
    LIST_ID_BRACKETED_VALUE_PATTERN,
  )?.[1];

  return (bracketedValue ?? listIdHeaderValue).trim().toLowerCase();
};

// A Google Group on the account's own domain (List-Id <security.twenty.com>)
// is the company's own shared inbox, not an outside mailing list.
export const isOwnDomainMailingListMessage = ({
  messageHeaders,
  connectedAccount,
}: {
  messageHeaders: MessageHeader[];
  connectedAccount: Pick<ConnectedAccountEntity, 'handle' | 'handleAliases'>;
}): boolean => {
  const listIdentifier = extractListIdentifier(messageHeaders);

  if (!isDefined(listIdentifier)) {
    return false;
  }

  const accountDomains = [
    connectedAccount.handle,
    ...(connectedAccount.handleAliases ?? []),
  ]
    .map((emailAddress) => getDomainFromEmail(emailAddress)?.toLowerCase())
    .filter(isNonEmptyString);

  return accountDomains.some((domain) => listIdentifier.endsWith(`.${domain}`));
};
