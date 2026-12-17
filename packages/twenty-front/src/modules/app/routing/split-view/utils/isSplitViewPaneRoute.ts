import { AppPath } from 'twenty-shared/types';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';

export const isSplitViewPaneRoute = ({
  routePath,
  params,
  firstPanePathname,
}: Pick<PaneRoute, 'routePath' | 'params'> & { firstPanePathname?: string }) =>
  routePath === AppPath.RecordIndexPage ||
  routePath === AppPath.RecordShowPage ||
  (firstPanePathname === INBOX_RECORD_INDEX_PATH &&
    routePath === AppPath.AiChatInbox &&
    params.threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT);
