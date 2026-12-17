import { isNonEmptyString } from '@sniptt/guards';

export const toTextOrNull = (value: unknown) =>
  isNonEmptyString(value) ? value : null;
