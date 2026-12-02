import { isAiChatPath } from '~/utils/isAiChatPath';
import { isInboxPath } from '~/utils/isInboxPath';

export const isAiModePath = ({
  pathname,
  shouldUseInboxRecordRoutes,
}: {
  pathname: string;
  shouldUseInboxRecordRoutes: boolean;
}) =>
  isAiChatPath(pathname) ||
  isInboxPath({ pathname, shouldUseInboxRecordRoutes });
