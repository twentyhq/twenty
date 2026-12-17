import { createPath, type Path, resolvePath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const getAiChatPageRoute = ({
  isInbox,
  threadId,
  inboxLocation,
  routeObjects,
}: {
  isInbox: boolean;
  threadId: string | null;
  inboxLocation?: Path;
  routeObjects?: WorkspaceRouteObject[];
}) => {
  if (!isInbox) {
    return getAppPath(AppPath.AiChat, { threadId });
  }

  const threadPath = isDefined(threadId)
    ? getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        objectRecordId: threadId,
      })
    : getAppPath(AppPath.AiChatInbox, {
        threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT,
      });

  if (!isDefined(inboxLocation)) {
    return threadPath;
  }

  const { pathname, search, hash } = inboxLocation;
  const standalonePath = createPath({ pathname: threadPath, search, hash });
  const hasList =
    isMatchingPathname(pathname, INBOX_RECORD_INDEX_PATH) ||
    new URLSearchParams(search).has('viewId');

  if (!hasList || !isDefined(routeObjects)) {
    return standalonePath;
  }

  return (
    buildSplitViewPathFromPaneLocations({
      routeObjects,
      firstPaneLocation: { pathname: INBOX_RECORD_INDEX_PATH, search, hash },
      secondPaneLocation: resolvePath(threadPath),
    }) ?? standalonePath
  );
};
