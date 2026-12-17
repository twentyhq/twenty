import { useContext } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxPageRoute = () => {
  const { threadId } = useParams();
  const location = useLocation();
  const pane = useContext(PaneContext);
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (isInboxEnabled && threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    return { isInSplitView: pane?.panePosition === 'second' };
  }

  if (!isInboxEnabled || !isDefined(threadId) || !isValidUuid(threadId)) {
    return {
      redirectTo: {
        pathname: isInboxEnabled
          ? INBOX_RECORD_INDEX_PATH
          : getAppPath(AppPath.AiChat, { threadId: threadId ?? null }),
        search: location.search,
        hash: location.hash,
      },
    };
  }

  return {
    redirectTo: getAiChatPageRoute({
      isInbox: true,
      threadId,
      inboxLocation: location,
      routeObjects: canDisplaySplitView ? routeObjects : undefined,
    }),
    state: location.state,
  };
};
