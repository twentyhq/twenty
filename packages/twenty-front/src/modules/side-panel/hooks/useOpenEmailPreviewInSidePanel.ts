import { useCallback } from 'react';
import { t } from '@lingui/core/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconEye } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenEmailPreviewInSidePanel = () => {
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openEmailPreviewInSidePanel = useCallback(() => {
    navigateSidePanelMenu({
      page: SidePanelPages.EmailPreview,
      pageTitle: t`Preview`,
      pageIcon: IconEye,
      pageId: v4(),
      resetNavigationStack: true,
    });
  }, [navigateSidePanelMenu]);

  return { openEmailPreviewInSidePanel };
};
