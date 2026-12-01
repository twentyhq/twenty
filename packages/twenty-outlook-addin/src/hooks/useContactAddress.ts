import { useSyncExternalStore } from 'react';

import { type EmailContact } from '../types/OpenEmail';
import { getContactAddress } from '../utils/email/getContactAddress';
import { subscribeToItemChanged } from '../utils/email/subscribeToItemChanged';

let lastContact: EmailContact | null = null;

const isSameContact = (contact: EmailContact | null) =>
  contact?.emailAddress === lastContact?.emailAddress &&
  contact?.displayName === lastContact?.displayName;

// useSyncExternalStore needs the same object back while the contact is unchanged
const getContactSnapshot = (): EmailContact | null => {
  const contact = getContactAddress();

  if (!isSameContact(contact)) {
    lastContact = contact;
  }

  return lastContact;
};

export const useContactAddress = (): EmailContact | null =>
  useSyncExternalStore(subscribeToItemChanged, getContactSnapshot);
