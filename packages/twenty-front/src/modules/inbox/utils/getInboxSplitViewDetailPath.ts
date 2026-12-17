import { createPath, type Params } from 'react-router-dom';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';

export const getInboxSplitViewDetailPath = ({
  firstPaneLocation,
  secondPaneLocation,
  params,
}: SplitViewPaneLocations & { params: Params }) => {
  const isThread =
    params.objectNameSingular === StandardObjectNameSingular.InboxThread;
  const isComposer = params.threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT;

  if (
    firstPaneLocation.pathname !== INBOX_RECORD_INDEX_PATH ||
    (!isThread && !isComposer)
  ) {
    return;
  }

  const viewId = new URLSearchParams(firstPaneLocation.search).get('viewId');

  if (!isDefined(viewId)) {
    return createPath(secondPaneLocation);
  }

  const search = new URLSearchParams(secondPaneLocation.search);
  search.set('viewId', viewId);

  return createPath({ ...secondPaneLocation, search: search.toString() });
};
