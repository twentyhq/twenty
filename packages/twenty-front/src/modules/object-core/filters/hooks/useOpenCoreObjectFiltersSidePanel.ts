import { useLingui } from '@lingui/react/macro';
import { IconFilter } from 'twenty-ui/icon';

import { type CoreObjectFiltersSidePanelPage } from '@/object-core/filters/types/CoreObjectFiltersSidePanelPage';
import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';

export const useOpenCoreObjectFiltersSidePanel = (
  page: CoreObjectFiltersSidePanelPage,
) => {
  const { t } = useLingui();
  const { navigateSidePanel } = useNavigateSidePanel();

  const openCoreObjectFiltersSidePanel = () => {
    navigateSidePanel({
      page,
      pageTitle: t`Filter`,
      pageIcon: IconFilter,
      resetNavigationStack: true,
    });
  };

  return { openCoreObjectFiltersSidePanel };
};
