import { useContext } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined, isValidUuid } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { SecondPaneCloseButton } from '@/pane-page/components/SecondPaneCloseButton';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxPage = () => {
  const { threadId } = useParams();
  const location = useLocation();
  const pane = useContext(PaneContext);
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  if (!isInboxEnabled) {
    return (
      <NavigatePreservingSearchAndHash
        to={getAppPath(AppPath.AiChat, { threadId: threadId ?? null })}
      />
    );
  }

  if (threadId === AI_CHAT_NEW_THREAD_PATH_SEGMENT) {
    const isInSplitView = pane?.panePosition === 'second';

    return (
      <AiChatNewThreadPageContent
        showInformationBanner={!isInSplitView}
        headerActions={isInSplitView ? <SecondPaneCloseButton /> : undefined}
      />
    );
  }

  if (!isDefined(threadId) || !isValidUuid(threadId)) {
    return <NavigatePreservingSearchAndHash to={INBOX_RECORD_INDEX_PATH} />;
  }

  return (
    <Navigate
      replace
      state={location.state}
      to={getAiChatPageRoute({
        isInbox: true,
        threadId,
        inboxLocation: location,
        routeObjects: canDisplaySplitView ? routeObjects : undefined,
      })}
    />
  );
};
