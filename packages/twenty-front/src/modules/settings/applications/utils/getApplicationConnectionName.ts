import { isNonEmptyString } from '@sniptt/guards';

export const getApplicationConnectionName = ({
  name,
  handle,
}: {
  name?: string | null;
  handle: string;
}): string => {
  const trimmedName = name?.trim();

  return isNonEmptyString(trimmedName) ? trimmedName : handle;
};
