import { useSyncExternalStore } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type EmailContact } from '../types/OpenEmail';
import { getContactAddress } from '../utils/email/getContactAddress';
import { subscribeToItemChanged } from '../utils/email/subscribeToItemChanged';

// useSyncExternalStore needs a stable snapshot, so the contact travels as one string
const getContactKey = () => {
  const contact = getContactAddress();

  return isDefined(contact) ? JSON.stringify(contact) : null;
};

export const useContactAddress = (): EmailContact | null => {
  const contactKey = useSyncExternalStore(
    subscribeToItemChanged,
    getContactKey,
  );

  if (!isDefined(contactKey)) {
    return null;
  }

  return JSON.parse(contactKey) as EmailContact;
};
