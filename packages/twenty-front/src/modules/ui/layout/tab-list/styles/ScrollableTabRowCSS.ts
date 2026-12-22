import { doNotTranslate } from 'twenty-shared/i18n';

import { TOUCH_HIDDEN_SCROLLBAR_CSS } from '@/ui/utilities/scroll/styles/TouchHiddenScrollbarCSS';

export const SCROLLABLE_TAB_ROW_CSS = doNotTranslate(`
  overflow-y: hidden;
  ${TOUCH_HIDDEN_SCROLLBAR_CSS}
`);
