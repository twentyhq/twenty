import { isDefined } from 'twenty-shared/utils';
// Read mode only: compose items expose async getters instead of these fields
export const getOpenMessageItem = (): Office.MessageRead | null => {
  const item = Office.context?.mailbox?.item;

  if (
    !isDefined(item) ||
    item.itemType !== Office.MailboxEnums.ItemType.Message
  ) {
    return null;
  }

  return item as Office.MessageRead;
};
