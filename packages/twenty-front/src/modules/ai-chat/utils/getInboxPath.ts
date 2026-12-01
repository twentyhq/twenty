import { isNonEmptyString } from '@sniptt/guards';
import { createPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';
import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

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

  const threadListLocation: SplitViewPaneLocation = {
    pathname: getAppPath(AppPath.RecordIndexPage, {
      objectNamePlural: inboxRecordRouteObjectNames.namePlural,
    }),
    search: isNonEmptyString(viewId)
      ? `?${new URLSearchParams({ viewId }).toString()}`
      : '',
    hash: '',
  };
  const threadListPath = createPath(threadListLocation);

  if (!isNonEmptyString(threadId)) {
    return threadListPath;
  }

  return (
    getSplitViewPath({
      firstPaneLocation: threadListLocation,
      secondPaneLocation: {
        pathname: getAppPath(AppPath.RecordShowPage, {
          objectNameSingular: inboxRecordRouteObjectNames.nameSingular,
          objectRecordId: threadId,
        }),
        search: '',
        hash: '',
      },
    }) ?? threadListPath
  );
};
