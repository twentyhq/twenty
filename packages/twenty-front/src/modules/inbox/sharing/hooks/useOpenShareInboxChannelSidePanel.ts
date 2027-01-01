import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconShare } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { sharedInboxChannelIdComponentState } from '@/inbox/sharing/states/sharedInboxChannelIdComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenShareInboxChannelSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openShareInboxChannelSidePanel = (channelId: string) => {
    const pageId = v4();

    store.set(
      sharedInboxChannelIdComponentState.atomFamily({ instanceId: pageId }),
      channelId,
    );

    navigateSidePanelMenu({
      page: SidePanelPages.ShareInboxChannel,
      pageTitle: t`Share`,
      pageIcon: IconShare,
      pageId,
      resetNavigationStack: true,
    });
  };

  return { openShareInboxChannelSidePanel };
};
