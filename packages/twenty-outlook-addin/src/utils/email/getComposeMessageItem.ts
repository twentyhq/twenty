import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

// A compose item's subject is an object with async getters, a read item's a string
export const getComposeMessageItem = (): Office.MessageCompose | null => {
  const item = Office.context?.mailbox?.item;

  if (
    !isDefined(item) ||
    item.itemType !== Office.MailboxEnums.ItemType.Message ||
    isString(item.subject)
  ) {
    return null;
  }

  return item as Office.MessageCompose;
};
