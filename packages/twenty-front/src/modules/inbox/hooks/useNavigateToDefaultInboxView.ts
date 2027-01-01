import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { inboxDefaultViewNavigationRequestIdState } from '@/inbox/states/inboxDefaultViewNavigationRequestIdState';
import { findInboxOpenView } from '@/inbox/utils/findInboxOpenView';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useNavigateToDefaultInboxView = () => {
  const store = useStore();
  const navigateApp = useNavigateApp();
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { loadObjectViews } = useLoadObjectViews();

  const navigateToDefaultInboxView = async (channelId?: string) => {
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
      try {
        await loadObjectViews(inboxThreadMetadata.id);
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));
        return;
      }

      if (store.get(requestIdAtom) !== requestId) {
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

    navigateApp(
      AppPath.RecordIndexPage,
      { objectNamePlural: inboxThreadMetadata.namePlural },
      { viewId: openView.id },
      { state: { isAiChatHandoffSkipped: true } },
    );
  };

  return { navigateToDefaultInboxView };
};
