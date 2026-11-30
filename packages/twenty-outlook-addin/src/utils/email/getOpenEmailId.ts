import { getOpenMessageItem } from './getOpenMessageItem';

export const getOpenEmailId = (): string | null => {
  const item = getOpenMessageItem();

  return item === null ? null : (item.itemId ?? item.internetMessageId);
};
