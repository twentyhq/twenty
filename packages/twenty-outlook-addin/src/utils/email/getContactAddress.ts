import { isDefined } from 'twenty-shared/utils';

import { type EmailContact } from '../../types/OpenEmail';
import { getComposeDraftSnapshot } from './composeDraftStore';
import { getComposeMessageItem } from './getComposeMessageItem';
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

const findOtherRecipient = ({
  recipients,
  userAddress,
}: {
  recipients: EmailContact[];
  userAddress: string | undefined;
}): EmailContact | null => {
  const recipient = recipients.find(
    ({ emailAddress }) => !isUserAddress({ emailAddress, userAddress }),
  );

  return isDefined(recipient)
    ? {
        displayName: recipient.displayName,
        emailAddress: recipient.emailAddress,
      }
    : null;
};

export const getContactAddress = (): EmailContact | null => {
  const userAddress = Office.context?.mailbox?.userProfile?.emailAddress;

  if (isDefined(getComposeMessageItem())) {
    const draft = getComposeDraftSnapshot();

    return isDefined(draft)
      ? findOtherRecipient({
          recipients: [...draft.to, ...draft.cc],
          userAddress,
        })
      : null;
  }

  const item = getOpenMessageItem();

  if (!isDefined(item)) {
    return null;
  }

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

  // A sent email's contact is its first other recipient, in To and then in Cc
  return findOtherRecipient({
    recipients: [...(item.to ?? []), ...(item.cc ?? [])],
    userAddress,
  });
};
