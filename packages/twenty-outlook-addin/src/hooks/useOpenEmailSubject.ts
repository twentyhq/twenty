import { useSyncExternalStore } from 'react';

import { getOpenMessageItem } from '../utils/email/getOpenMessageItem';
import { subscribeToItemChanged } from '../utils/email/subscribeToItemChanged';

const getOpenEmailSubject = () => getOpenMessageItem()?.subject ?? null;

export const useOpenEmailSubject = (): string | null =>
  useSyncExternalStore(subscribeToItemChanged, getOpenEmailSubject);
