import { isDefined } from 'twenty-shared/utils';
import { getOpenMessageItem } from './getOpenMessageItem';

export const getOpenEmailId = (): string | null => {
  const item = getOpenMessageItem();

  return !isDefined(item) ? null : (item.itemId ?? item.internetMessageId);
};
