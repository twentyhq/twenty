import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconShare } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { sharedViewIdComponentState } from '@/views/sharing/states/sharedViewIdComponentState';

export const useOpenShareViewSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openShareViewSidePanel = (viewId: string) => {
    const pageId = v4();

    store.set(
      sharedViewIdComponentState.atomFamily({ instanceId: pageId }),
      viewId,
    );

    navigateSidePanelMenu({
      page: SidePanelPages.ShareView,
      pageTitle: t`Share`,
      pageIcon: IconShare,
      pageId,
      resetNavigationStack: true,
    });
  };

  return { openShareViewSidePanel };
};
