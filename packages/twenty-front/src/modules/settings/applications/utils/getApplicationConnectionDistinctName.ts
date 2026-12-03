import { isNonEmptyString } from '@sniptt/guards';

export const getApplicationConnectionDistinctName = ({
  name,
  handle,
}: {
  name?: string | null;
  handle: string;
}): string | null => (isNonEmptyString(name) && name !== handle ? name : null);
