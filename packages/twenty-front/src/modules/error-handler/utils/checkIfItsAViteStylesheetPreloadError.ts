import { VITE_STYLESHEET_PRELOAD_ERROR_MESSAGE } from '@/error-handler/constants/ViteStylesheetPreloadErrorMessage';

export const checkIfItsAViteStylesheetPreloadError = (error: unknown) =>
  error instanceof Error &&
  error.message.includes(VITE_STYLESHEET_PRELOAD_ERROR_MESSAGE);
