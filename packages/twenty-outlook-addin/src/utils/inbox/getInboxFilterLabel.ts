import { i18n } from '../../shared/i18n';
import { type InboxFilter } from '../../types/InboxFilter';

// Same names as the filters in Twenty's Inbox
export const getInboxFilterLabel = (filter: InboxFilter): string => {
  switch (filter) {
    case 'active':
      return i18n._('Open');
    case 'needsInput':
      return i18n._('Needs input');
    case 'mentions':
      return i18n._('Mentions');
    case 'assigned':
      return i18n._('Assigned to me');
  }
};
