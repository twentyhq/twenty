import { doNotTranslate } from 'twenty-shared/i18n';

export const HIDDEN_SCROLLBAR_CSS = doNotTranslate(`
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`);
