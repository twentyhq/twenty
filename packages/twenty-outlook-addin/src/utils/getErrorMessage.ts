import { isNonEmptyString } from '@sniptt/guards';
import { i18n } from '../shared/i18n';

export const getErrorMessage = (error: unknown): string =>
  error instanceof Error && isNonEmptyString(error.message)
    ? error.message
    : i18n._('Something went wrong. Try again.');
