import { isNonEmptyString } from '@sniptt/guards';
import { useSyncExternalStore } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../shared/i18n';
import { getComposeDraftSnapshot } from '../utils/email/composeDraftStore';
import { getComposeMessageItem } from '../utils/email/getComposeMessageItem';
import { getOpenMessageItem } from '../utils/email/getOpenMessageItem';
import { subscribeToOpenEmail } from '../utils/email/subscribeToOpenEmail';

const getOpenEmailSubject = () => {
  if (isDefined(getComposeMessageItem())) {
    const draftSubject = getComposeDraftSnapshot()?.subject.trim();

    return isNonEmptyString(draftSubject) ? draftSubject : i18n._('Your draft');
  }

  const item = getOpenMessageItem();

  if (!isDefined(item)) {
    return null;
  }

  return isNonEmptyString(item.subject.trim())
    ? item.subject
    : i18n._('(No subject)');
};

export const useOpenEmailSubject = (): string | null =>
  useSyncExternalStore(subscribeToOpenEmail, getOpenEmailSubject);
