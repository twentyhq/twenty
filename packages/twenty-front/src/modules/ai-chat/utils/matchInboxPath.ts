import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { INBOX_THREAD_OBJECT_NAME_PLURAL } from '@/ai-chat/constants/InboxThreadObjectNamePlural';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

type InboxPathMatch = {
  threadId: string | undefined;
  isRecordRoute: boolean;
};

const matchInboxRecordRoute = (pathname: string): InboxPathMatch | null => {
  const recordPage = matchRecordPagePath(pathname);

  if (
    recordPage?.type === 'record' &&
    recordPage.objectNameSingular === StandardObjectNameSingular.AgentChatThread
  ) {
    return { threadId: recordPage.objectRecordId, isRecordRoute: true };
  }

  if (
    recordPage?.type === 'list' &&
    recordPage.objectNamePlural === INBOX_THREAD_OBJECT_NAME_PLURAL
  ) {
    return { threadId: undefined, isRecordRoute: true };
  }

  return null;
};

export const matchInboxPath = ({
  pathname,
  shouldUseInboxRecordRoutes,
}: {
  pathname: string;
  shouldUseInboxRecordRoutes: boolean;
}): InboxPathMatch | null => {
  const legacyInboxMatch = matchPath(AppPath.AiChatInbox, pathname);

  if (isDefined(legacyInboxMatch)) {
    return { threadId: legacyInboxMatch.params.threadId, isRecordRoute: false };
  }

  if (!shouldUseInboxRecordRoutes) {
    return null;
  }

  const splitViewPaneLocations = getSplitViewPaneLocations({
    pathname,
    search: '',
    hash: '',
  });

  const panePathnames = isDefined(splitViewPaneLocations)
    ? [
        splitViewPaneLocations.firstPaneLocation.pathname,
        splitViewPaneLocations.secondPaneLocation.pathname,
      ]
    : [pathname];

  const inboxRecordRouteMatches = panePathnames
    .map(matchInboxRecordRoute)
    .filter(isDefined);

  if (!isNonEmptyArray(inboxRecordRouteMatches)) {
    return null;
  }

  return {
    threadId: inboxRecordRouteMatches.find(({ threadId }) =>
      isDefined(threadId),
    )?.threadId,
    isRecordRoute: true,
  };
};
