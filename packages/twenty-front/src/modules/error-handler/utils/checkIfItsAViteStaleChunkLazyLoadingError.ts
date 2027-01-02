import { doNotTranslate } from 'twenty-shared/i18n';

import { VITE_STYLESHEET_PRELOAD_ERROR_MESSAGE } from '@/error-handler/constants/ViteStylesheetPreloadErrorMessage';

const VITE_STALE_CHUNK_ERROR_MESSAGES = [
  ...doNotTranslate([
    'Failed to fetch dynamically imported module',
    'error loading dynamically imported module',
    'Importing a module script failed',
  ]),
  VITE_STYLESHEET_PRELOAD_ERROR_MESSAGE,
];

export const checkIfItsAViteStaleChunkLazyLoadingError = (error: Error) => {
  return VITE_STALE_CHUNK_ERROR_MESSAGES.some((staleChunkErrorMessage) =>
    error.message.includes(staleChunkErrorMessage),
  );
};
