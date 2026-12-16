import { isNonEmptyString, isString } from '@sniptt/guards';

export const getLinkedinSalesListIdOrThrow = (listId: unknown): string => {
  const trimmedListId = isString(listId) ? listId.trim() : '';

  if (!isNonEmptyString(trimmedListId)) {
    throw new Error('listId is required.');
  }

  return trimmedListId;
};
