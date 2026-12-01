import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';

export const getInboxPath = ({
  threadId,
  inboxRecordRouteObjectNames,
  viewId,
}: {
  threadId: string | null;
  inboxRecordRouteObjectNames: InboxRecordRouteObjectNames | null;
  viewId?: string | null;
}) => {
  if (!isDefined(inboxRecordRouteObjectNames)) {
    return getAppPath(AppPath.AiChatInbox, { threadId });
  }

  const queryParams = isNonEmptyString(viewId) ? { viewId } : undefined;

  if (!isNonEmptyString(threadId)) {
    return getAppPath(
      AppPath.RecordIndexPage,
      { objectNamePlural: inboxRecordRouteObjectNames.namePlural },
      queryParams,
    );
  }

  return getAppPath(
    AppPath.RecordSplitViewPage,
    {
      objectNamePlural: inboxRecordRouteObjectNames.namePlural,
      objectRecordId: threadId,
    },
    queryParams,
  );
};
