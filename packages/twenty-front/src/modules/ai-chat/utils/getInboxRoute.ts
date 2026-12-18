import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const getInboxRoute = (pathname: string) => {
  const inbox = matchPath(AppPath.AiChatInbox, pathname);

  if (isDefined(inbox)) {
    return inbox.params;
  }

  const paths = Object.values(getPanePathnames(pathname)).filter(isDefined);
  const thread = paths
    .map((path) => matchPath(AppPath.RecordShowPage, path)?.params)
    .find(
      (params) =>
        params?.objectNameSingular === StandardObjectNameSingular.InboxThread,
    );

  if (isDefined(thread)) {
    return { threadId: thread.objectRecordId };
  }

  if (
    paths.some(
      (path) =>
        matchPath(AppPath.RecordIndexPage, path)?.params.objectNamePlural ===
        StandardObjectNamePlural.InboxThread,
    )
  ) {
    return { threadId: undefined };
  }
};
