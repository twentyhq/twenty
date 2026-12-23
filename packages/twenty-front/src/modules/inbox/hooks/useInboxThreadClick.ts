import { useStore } from 'jotai';
import { resolvePath, useLocation, useNavigate } from 'react-router-dom';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { OpenRecordIn, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { updateAiChatNewThreadRecipientsAndRequestFocus } from '@/ai-chat/composer/utils/updateAiChatNewThreadRecipientsAndRequestFocus';
import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getAiChatPageThreadId } from '@/ai-chat/utils/getAiChatPageThreadId';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { isNewInboxThreadRecordPageOpenAtPathname } from '@/inbox/utils/isNewInboxThreadRecordPageOpenAtPathname';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxThreadClick = (
  options: Parameters<typeof useAiChatThreadClick>[0] = {},
) => {
  const store = useStore();
  const { handleThreadClick: openChat } = useAiChatThreadClick(options);
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const objectNameSingular = StandardObjectNameSingular.InboxThread;
  const openRecordIn = useResolveOpenRecordIn(objectNameSingular);
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const location = useLocation();
  const navigate = useNavigate();
  const routeObjects = useWorkspaceRouteObjects();

  const handleDirectMessageClick = (recordId: string) => {
    if (openRecordIn === OpenRecordIn.SIDE_PANEL) {
      openRecordInSidePanel({
        objectNameSingular,
        recordId,
        resetNavigationStack: true,
      });
      return;
    }

    const recordPath = getRecordShowPagePath({ objectNameSingular, recordId });
    const splitViewPath =
      openRecordIn === OpenRecordIn.SPLIT_VIEW
        ? buildSplitViewPathFromPaneLocations({
            routeObjects,
            firstPaneLocation: getPaneLocation({
              location,
              panePosition: 'first',
            }),
            secondPaneLocation: resolvePath(recordPath),
          })
        : null;

    void closeSidePanelMenu();
    navigate(splitViewPath ?? recordPath, {
      surface: 'main',
      state: { isAiChatHandoffSkipped: true },
    });
  };

  const handleNewDirectMessageClick = (workspaceMemberId?: string) => {
    const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
    const { pathname } = location;

    store.set(isWorkspaceSetupChatActiveState.atom, false);
    updateAiChatNewThreadRecipientsAndRequestFocus({
      store,
      directMessageWorkspaceMemberIds: isDefined(workspaceMemberId)
        ? [workspaceMemberId]
        : [],
    });

    if (
      isNewInboxThreadRecordPageOpenAtPathname(pathname) ||
      getAiChatPageThreadId({ pathname, newAiChatThreadId }) ===
        newAiChatThreadId
    ) {
      return;
    }

    handleDirectMessageClick(AI_CHAT_NEW_THREAD_PATH_SEGMENT);
  };

  const handleThreadClick = (
    thread: Pick<AiChatThreadRecord, 'id' | 'conversationType'>,
  ) => {
    if (
      isInboxEnabled &&
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
    ) {
      handleDirectMessageClick(thread.id);
      return;
    }

    openChat(thread);
  };

  return {
    handleThreadClick,
    handleDirectMessageClick,
    handleNewDirectMessageClick,
  };
};
