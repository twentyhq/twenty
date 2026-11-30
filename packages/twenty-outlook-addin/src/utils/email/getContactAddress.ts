import { isDefined } from 'twenty-shared/utils';
import { type EmailContact } from '../../types/OpenEmail';
import { getOpenMessageItem } from './getOpenMessageItem';

const isSameAddress = (first: string, second: string | undefined) =>
  isDefined(second) && first.toLowerCase() === second.toLowerCase();

// The contact is the other party: the sender, or the first recipient of an email the person sent
export const getContactAddress = (): EmailContact | null => {
  const item = getOpenMessageItem();

  if (!isDefined(item)) {
    return null;
  }

  const userAddress = Office.context.mailbox.userProfile?.emailAddress;
  const sender = item.from;

  if (sender && !isSameAddress(sender.emailAddress, userAddress)) {
    return {
      displayName: sender.displayName,
      emailAddress: sender.emailAddress,
    };
  }

  const recipient = (item.to ?? []).find(
    ({ emailAddress }) => !isSameAddress(emailAddress, userAddress),
  );

  return recipient
    ? {
        displayName: recipient.displayName,
        emailAddress: recipient.emailAddress,
      }
    : null;
};
