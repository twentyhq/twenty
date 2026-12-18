import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { areMetadataItemRelationsFullyLoadedFamilySelector } from '@/metadata-store/states/areMetadataItemRelationsFullyLoadedFamilySelector';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { useLoadObjectViews } from '@/views/hooks/useLoadObjectViews';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useOpenInboxView = () => {
  const store = useStore();
  const navigate = useNavigateApp();
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { loadObjectViews } = useLoadObjectViews();

  const openInboxView = async (channelId?: string) => {
    const objectMetadataItem = store.get(
      aiChatThreadObjectMetadataItemSelector.atom,
    );
    const destination = inboxViewScopeFamilySelector.selectorFamily({
      viewId: null,
      defaultChannelId: channelId,
    });
    const areViewsLoaded =
      isDefined(objectMetadataItem) &&
      store.get(
        areMetadataItemRelationsFullyLoadedFamilySelector.selectorFamily({
          metadataEntityKey: 'objectMetadataItems',
          id: objectMetadataItem.id,
        }),
      );

    if (
      isDefined(objectMetadataItem) &&
      (!areViewsLoaded || !isDefined(store.get(destination)))
    ) {
      try {
        await loadObjectViews(objectMetadataItem.id);
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));
        return;
      }
    }

    const view = store.get(destination)?.currentView;

    if (!isDefined(view)) {
      enqueueToast({
        status: 'error',
        children: t`This page isn't available.`,
      });
      return;
    }

    navigate(
      AppPath.RecordIndexPage,
      {
        objectNamePlural: StandardObjectNamePlural.InboxThread,
      },
      { viewId: view.id },
    );
  };

  return { openInboxView };
};
