import { i18n } from '../shared/i18n';

export const getErrorMessage = (error: unknown): string =>
  error instanceof Error && error.message !== ''
    ? error.message
    : i18n._('Something went wrong. Try again.');
