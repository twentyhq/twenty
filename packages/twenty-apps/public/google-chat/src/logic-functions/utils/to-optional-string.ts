import { isNonEmptyString } from '@sniptt/guards';

export const toOptionalString = (value: string | undefined) =>
  isNonEmptyString(value) ? value : undefined;
