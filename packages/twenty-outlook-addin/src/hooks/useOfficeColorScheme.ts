import { useSyncExternalStore } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { doNotTranslate } from 'twenty-shared/i18n';
import { subscribeToMailboxEvent } from '../utils/email/subscribeToMailboxEvent';
import { isDarkColor } from '../utils/isDarkColor';

type ColorScheme = 'light' | 'dark';

const MAILBOX_REQUIREMENT_SET = doNotTranslate('Mailbox');
const THEME_CHANGED_EVENT_API_VERSION = '1.14';

// Outlook does not support OfficeTheme.isDarkTheme, so the scheme comes from the body color
const getColorScheme = (): ColorScheme => {
  const bodyBackgroundColor = Office.context?.officeTheme?.bodyBackgroundColor;

  return isDefined(bodyBackgroundColor) && isDarkColor(bodyBackgroundColor)
    ? 'dark'
    : 'light';
};

const subscribe = (onThemeChange: () => void) => {
  const mailbox = Office.context?.mailbox;

  if (
    !isDefined(mailbox) ||
    !Office.context.requirements.isSetSupported(
      MAILBOX_REQUIREMENT_SET,
      THEME_CHANGED_EVENT_API_VERSION,
    )
  ) {
    return () => {};
  }

  return subscribeToMailboxEvent({
    eventName: 'OfficeThemeChanged',
    listener: onThemeChange,
  });
};

export const useOfficeColorScheme = (): ColorScheme =>
  useSyncExternalStore(subscribe, getColorScheme);
