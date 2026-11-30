import { useSyncExternalStore } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type EmailContact } from '../types/OpenEmail';
import { getContactAddress } from '../utils/email/getContactAddress';
import { subscribeToItemChanged } from '../utils/email/subscribeToItemChanged';

const SEPARATOR = '\n';

// useSyncExternalStore needs a stable snapshot, so the contact travels as one string
const getContactKey = () => {
  const contact = getContactAddress();

  return !isDefined(contact)
    ? null
    : `${contact.emailAddress}${SEPARATOR}${contact.displayName}`;
};

export const useContactAddress = (): EmailContact | null => {
  const contactKey = useSyncExternalStore(
    subscribeToItemChanged,
    getContactKey,
  );

  if (!isDefined(contactKey)) {
    return null;
  }

  const [emailAddress, displayName] = contactKey.split(SEPARATOR);

  return { emailAddress, displayName };
};
