import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { inboxDefaultViewNavigationRequestIdState } from '@/inbox/states/inboxDefaultViewNavigationRequestIdState';
import { findInboxOpenView } from '@/inbox/utils/findInboxOpenView';
import { getInboxViewPath } from '@/inbox/utils/getInboxViewPath';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';

export const useNavigateToDefaultInboxView = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const routeObjects = useWorkspaceRouteObjects();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { loadObjectViews } = useLoadObjectViews();

  const navigateToDefaultInboxView = async ({
    channelId,
    threadId,
    shouldReplace = false,
  }: {
    channelId?: string;
    threadId?: string;
    shouldReplace?: boolean;
  } = {}) => {
    const inboxThreadMetadata = store.get(
      aiChatThreadObjectMetadataItemSelector.atom,
    );

    if (!isDefined(inboxThreadMetadata)) {
      return;
    }

    const requestIdAtom = inboxDefaultViewNavigationRequestIdState.atom;
    const requestId = store.get(requestIdAtom) + 1;
    store.set(requestIdAtom, requestId);

    const inboxViews = viewsFromObjectMetadataItemFamilySelector.selectorFamily(
      {
        objectMetadataItemId: inboxThreadMetadata.id,
      },
    );
    const getOpenView = () =>
      findInboxOpenView({
        views: store.get(inboxViews),
        channelId,
        channelFieldId: inboxThreadMetadata.fields.find(
          (field) => field.name === 'channelId',
        )?.id,
      });

    let openView = getOpenView();

    if (!isDefined(openView)) {
      const initialUrl = window.location.href;

      try {
        await loadObjectViews(inboxThreadMetadata.id);
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));
        return;
      }

      if (
        store.get(requestIdAtom) !== requestId ||
        window.location.href !== initialUrl
      ) {
        return;
      }

      openView = getOpenView();
    }

    if (!isDefined(openView)) {
      enqueueToast({
        status: 'error',
        children: t`This page isn't available.`,
      });
      return;
    }

    assertIsDefinedOrThrow(appNavigator);

    if (isDefined(threadId)) {
      store.set(isWorkspaceSetupChatActiveState.atom, false);
      void closeSidePanelMenu();
    }

    const navigate = shouldReplace ? appNavigator.replace : appNavigator.push;

    navigate(
      getInboxViewPath({
        routeObjects,
        objectNamePlural: inboxThreadMetadata.namePlural,
        viewId: openView.id,
        threadId,
      }),
      { isAiChatHandoffSkipped: true },
      { surface: 'main' },
    );
  };

  return { navigateToDefaultInboxView };
};
