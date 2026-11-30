import { useSyncExternalStore } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { doNotTranslate } from '../shared/utils/doNotTranslate';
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

  mailbox.addHandlerAsync(Office.EventType.OfficeThemeChanged, onThemeChange);

  return () => {
    mailbox.removeHandlerAsync(Office.EventType.OfficeThemeChanged);
  };
};

export const useOfficeColorScheme = (): ColorScheme =>
  useSyncExternalStore(subscribe, getColorScheme);
