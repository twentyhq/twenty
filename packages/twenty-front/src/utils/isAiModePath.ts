import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';
import { isAiChatPath } from '~/utils/isAiChatPath';
import { isInboxPath } from '~/utils/isInboxPath';

export const isAiModePath = ({
  pathname,
  inboxRecordRouteObjectNames,
}: {
  pathname: string;
  inboxRecordRouteObjectNames: InboxRecordRouteObjectNames | null;
}) =>
  isAiChatPath(pathname) ||
  isInboxPath({ pathname, inboxRecordRouteObjectNames });
