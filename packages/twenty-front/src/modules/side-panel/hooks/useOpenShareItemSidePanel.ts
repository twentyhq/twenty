import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { type SidePanelPages } from 'twenty-shared/types';
import { IconShare } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sharedItemIdComponentState } from '@/side-panel/pages/share-record/states/sharedItemIdComponentState';

export const useOpenShareItemSidePanel = (
  page: SidePanelPages.ShareView | SidePanelPages.ShareInboxChannel,
) => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openShareItemSidePanel = (itemId: string) => {
    const pageId = v4();

    store.set(
      sharedItemIdComponentState.atomFamily({ instanceId: pageId }),
      itemId,
    );

    navigateSidePanelMenu({
      page,
      pageTitle: t`Share`,
      pageIcon: IconShare,
      pageId,
      resetNavigationStack: true,
    });
  };

  return { openShareItemSidePanel };
};
