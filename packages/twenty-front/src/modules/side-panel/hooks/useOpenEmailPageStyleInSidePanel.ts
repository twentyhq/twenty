import { useCallback } from 'react';
import { t } from '@lingui/core/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconPaint } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { campaignEmailPreviewDeviceState } from '@/activities/emails/states/campaignEmailPreviewDeviceState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const useOpenEmailPageStyleInSidePanel = () => {
  const { navigateSidePanelMenu } = useSidePanelMenu();
  const setCampaignEmailPreviewDevice = useSetAtomState(
    campaignEmailPreviewDeviceState,
  );

  const openEmailPageStyleInSidePanel = useCallback(() => {
    setCampaignEmailPreviewDevice(null);
    navigateSidePanelMenu({
      page: SidePanelPages.EmailPageStyle,
      pageTitle: t`Email style`,
      pageIcon: IconPaint,
      pageId: v4(),
      resetNavigationStack: true,
    });
  }, [navigateSidePanelMenu, setCampaignEmailPreviewDevice]);

  return { openEmailPageStyleInSidePanel };
};
