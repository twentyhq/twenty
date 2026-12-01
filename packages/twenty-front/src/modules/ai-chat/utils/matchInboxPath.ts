import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';

type InboxPathMatch = {
  threadId: string | undefined;
  isRecordRoute: boolean;
};

const matchInboxRecordRoute = ({
  pathname,
  inboxRecordRouteObjectNames,
}: {
  pathname: string;
  inboxRecordRouteObjectNames: InboxRecordRouteObjectNames;
}): InboxPathMatch | null => {
  const recordShowMatch = matchPath(AppPath.RecordShowPage, pathname);

  if (
    recordShowMatch?.params.objectNameSingular ===
    inboxRecordRouteObjectNames.nameSingular
  ) {
    return {
      threadId: recordShowMatch.params.objectRecordId,
      isRecordRoute: true,
    };
  }

  const recordIndexMatch = matchPath(AppPath.RecordIndexPage, pathname);

  if (
    recordIndexMatch?.params.objectNamePlural ===
    inboxRecordRouteObjectNames.namePlural
  ) {
    return { threadId: undefined, isRecordRoute: true };
  }

  return null;
};

export const matchInboxPath = ({
  pathname,
  inboxRecordRouteObjectNames,
}: {
  pathname: string;
  inboxRecordRouteObjectNames: InboxRecordRouteObjectNames | null;
}): InboxPathMatch | null => {
  const legacyInboxMatch = matchPath(AppPath.AiChatInbox, pathname);

  if (isDefined(legacyInboxMatch)) {
    return { threadId: legacyInboxMatch.params.threadId, isRecordRoute: false };
  }

  if (!isDefined(inboxRecordRouteObjectNames)) {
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
    .map((panePathname) =>
      matchInboxRecordRoute({
        pathname: panePathname,
        inboxRecordRouteObjectNames,
      }),
    )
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
