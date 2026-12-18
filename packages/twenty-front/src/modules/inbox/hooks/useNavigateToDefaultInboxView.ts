import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { inboxDefaultViewNavigationRequestIdState } from '@/inbox/states/inboxDefaultViewNavigationRequestIdState';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useNavigateToDefaultInboxView = () => {
  const store = useStore();
  const navigateApp = useNavigateApp();
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { loadObjectViews } = useLoadObjectViews();

  const navigateToDefaultInboxView = async (channelId?: string) => {
    const navigationRequestId =
      store.get(inboxDefaultViewNavigationRequestIdState.atom) + 1;

    store.set(
      inboxDefaultViewNavigationRequestIdState.atom,
      navigationRequestId,
    );

    const inboxThreadMetadataId = store.get(
      aiChatThreadObjectMetadataItemSelector.atom,
    )?.id;
    const defaultInboxViewScopeAtom =
      inboxViewScopeFamilySelector.selectorFamily({
        defaultChannelId: channelId,
      });

    if (
      isDefined(inboxThreadMetadataId) &&
      !isDefined(store.get(defaultInboxViewScopeAtom))
    ) {
      try {
        await loadObjectViews(inboxThreadMetadataId);
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));
        return;
      }
    }

    if (
      store.get(inboxDefaultViewNavigationRequestIdState.atom) !==
      navigationRequestId
    ) {
      return;
    }

    const defaultViewId = store.get(defaultInboxViewScopeAtom)?.viewId;

    if (!isDefined(defaultViewId)) {
      enqueueToast({
        status: 'error',
        children: t`This page isn't available.`,
      });
      return;
    }

    navigateApp(
      AppPath.RecordIndexPage,
      {
        objectNamePlural: StandardObjectNamePlural.InboxThread,
      },
      { viewId: defaultViewId },
    );
  };

  return { navigateToDefaultInboxView };
};
