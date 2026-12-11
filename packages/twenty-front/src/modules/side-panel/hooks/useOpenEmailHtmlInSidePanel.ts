import { useCallback } from 'react';
import { t } from '@lingui/core/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { IconCode } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenEmailHtmlInSidePanel = () => {
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openEmailHtmlInSidePanel = useCallback(() => {
    navigateSidePanelMenu({
      page: SidePanelPages.EmailHtml,
      pageTitle: t`HTML`,
      pageIcon: IconCode,
      pageId: v4(),
      resetNavigationStack: true,
    });
  }, [navigateSidePanelMenu]);

  return { openEmailHtmlInSidePanel };
};
