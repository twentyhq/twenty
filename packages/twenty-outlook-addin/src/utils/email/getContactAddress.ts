import { isDefined } from 'twenty-shared/utils';
import { type EmailContact } from '../../types/OpenEmail';
import { getOpenMessageItem } from './getOpenMessageItem';

const isUserAddress = ({
  emailAddress,
  userAddress,
}: {
  emailAddress: string;
  userAddress: string | undefined;
}) =>
  isDefined(userAddress) &&
  emailAddress.toLowerCase() === userAddress.toLowerCase();

export const getContactAddress = (): EmailContact | null => {
  const item = getOpenMessageItem();

  if (!isDefined(item)) {
    return null;
  }

  const userAddress = Office.context.mailbox.userProfile?.emailAddress;
  const sender = item.from;

  if (
    isDefined(sender) &&
    !isUserAddress({ emailAddress: sender.emailAddress, userAddress })
  ) {
    return {
      displayName: sender.displayName,
      emailAddress: sender.emailAddress,
    };
  }

  const recipient = (item.to ?? []).find(
    ({ emailAddress }) => !isUserAddress({ emailAddress, userAddress }),
  );

  return isDefined(recipient)
    ? {
        displayName: recipient.displayName,
        emailAddress: recipient.emailAddress,
      }
    : null;
};
