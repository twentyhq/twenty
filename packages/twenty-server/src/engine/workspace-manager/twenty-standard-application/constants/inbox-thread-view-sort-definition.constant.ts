import { type STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewSortDirection } from 'twenty-shared/types';

export const INBOX_THREAD_VIEW_SORT_DEFINITION = {
  fieldName: 'lastActivityAt',
  direction: ViewSortDirection.DESC,
} as const satisfies {
  fieldName: keyof typeof STANDARD_OBJECTS.agentChatThread.fields;
  direction: ViewSortDirection;
};
