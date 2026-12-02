import { isNonEmptyString } from '@sniptt/guards';
import { createPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { INBOX_THREAD_OBJECT_NAME_PLURAL } from '@/ai-chat/constants/InboxThreadObjectNamePlural';
import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const getInboxPath = ({
  threadId,
  shouldUseInboxRecordRoutes,
  viewId,
}: {
  threadId: string | null;
  shouldUseInboxRecordRoutes: boolean;
  viewId?: string | null;
}) => {
  if (!shouldUseInboxRecordRoutes) {
    return getAppPath(AppPath.AiChatInbox, { threadId });
  }

  const threadListLocation: SplitViewPaneLocation = {
    pathname: getAppPath(AppPath.RecordIndexPage, {
      objectNamePlural: INBOX_THREAD_OBJECT_NAME_PLURAL,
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
          objectNameSingular: StandardObjectNameSingular.AgentChatThread,
          objectRecordId: threadId,
        }),
        search: '',
        hash: '',
      },
    }) ?? threadListPath
  );
};
