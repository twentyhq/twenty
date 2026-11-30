import { i18n } from '@lingui/core';
import { isNonEmptyString } from '@sniptt/guards';

import { messages } from '../locales/en';

if (!isNonEmptyString(i18n.locale)) {
  i18n.load('en', messages);
  i18n.activate('en');
}

export { i18n };
