import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { createPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  getAppPath,
  isDefined,
  isPlainObject,
} from 'twenty-shared/utils';

import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { getInboxListPaneLocation } from '@/ai-chat/utils/getInboxListPaneLocation';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isInboxPath } from '~/utils/isInboxPath';
import { isAiModePath } from '~/utils/isAiModePath';

export const useProjectAiChatThreadToUrl = () => {
  const navigateApp = useNavigateApp();
  const appNavigator = useContext(AppNavigatorContext);
  const routeObjects = useWorkspaceRouteObjects();
  const store = useStore();

  const projectAiChatThreadToUrl = useCallback(
    (threadId: string) => {
      const { pathname, search, hash } = window.location;

      if (!isAiModePath(pathname)) {
        return;
      }

      const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);
      const currentAiChatPageThreadId = getCurrentAiChatPageThreadId(store);
      const inboxListPaneLocation = getInboxListPaneLocation({
        pathname,
        search,
        hash,
      });

      if (isDefined(inboxListPaneLocation) && !isNewChat) {
        if (currentAiChatPageThreadId === threadId) {
          return;
        }

        const splitViewPath = buildSplitViewPathFromPaneLocations({
          routeObjects,
          firstPaneLocation: inboxListPaneLocation,
          secondPaneLocation: {
            pathname: getAppPath(AppPath.RecordShowPage, {
              objectNameSingular: StandardObjectNameSingular.InboxThread,
              objectRecordId: threadId,
            }),
            search: '',
            hash: '',
          },
        });

        if (isDefined(splitViewPath)) {
          assertIsDefinedOrThrow(appNavigator);
          appNavigator.push(splitViewPath);

          return;
        }
      }

      const aiChatPageRoute = getAiChatPageRoute({
        isInbox: isInboxPath(pathname),
        threadId: isNewChat ? null : threadId,
      });
      const currentHistoryEntryState = getCurrentHistoryEntryState();

      navigateApp(
        aiChatPageRoute.appPath,
        { threadId: aiChatPageRoute.threadId },
        undefined,
        {
          replace:
            isDefined(currentAiChatPageThreadId) &&
            !isDefined(inboxListPaneLocation),
          state: isDefined(inboxListPaneLocation)
            ? {
                ...(isPlainObject(currentHistoryEntryState)
                  ? currentHistoryEntryState
                  : {}),
                inboxListLocation: createPath(inboxListPaneLocation),
              }
            : currentHistoryEntryState,
        },
      );
    },
    [appNavigator, navigateApp, routeObjects, store],
  );

  return { projectAiChatThreadToUrl };
};
