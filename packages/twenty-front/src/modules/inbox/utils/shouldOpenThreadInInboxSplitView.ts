import { InboxThreadConversationType } from 'twenty-shared/ai';

export const shouldOpenThreadInInboxSplitView = ({
  isInboxEnabled,
  conversationType,
}: {
  isInboxEnabled: boolean;
  conversationType?: InboxThreadConversationType;
}) =>
  isInboxEnabled &&
  conversationType === InboxThreadConversationType.DIRECT_MESSAGE;
