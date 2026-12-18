import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { LEGACY_AGENT_CHAT_THREAD_OBJECT_NAME_SINGULAR } from '@/object-core/constants/LegacyAgentChatThreadObjectNameSingular';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getInboxRouteParams = (pathname: string) => {
  const legacyInboxMatch = matchPath(AppPath.AiChatInbox, pathname);

  if (isDefined(legacyInboxMatch)) {
    return legacyInboxMatch.params;
  }

  const panePathnames = Object.values(getPanePathnames(pathname)).filter(
    isDefined,
  );
  const threadRouteParams = panePathnames
    .map((path) => matchPath(AppPath.RecordShowPage, path)?.params)
    .find(
      (params) =>
        params?.objectNameSingular === StandardObjectNameSingular.InboxThread ||
        params?.objectNameSingular ===
          LEGACY_AGENT_CHAT_THREAD_OBJECT_NAME_SINGULAR,
    );

  if (isDefined(threadRouteParams)) {
    return { threadId: threadRouteParams.objectRecordId };
  }

  const hasInboxListPane = panePathnames.some(
    (path) =>
      matchPath(AppPath.RecordIndexPage, path)?.params.objectNamePlural ===
      StandardObjectNamePlural.InboxThread,
  );

  if (hasInboxListPane) {
    return { threadId: undefined };
  }
};
