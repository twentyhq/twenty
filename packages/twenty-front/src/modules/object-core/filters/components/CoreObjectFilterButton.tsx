import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconFilter } from 'twenty-ui/icon';

import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { type CoreObjectFiltersSidePanelPage } from '@/object-core/filters/types/CoreObjectFiltersSidePanelPage';

type CoreObjectFilterButtonProps = {
  isFilterActive: boolean;
  filtersPage: CoreObjectFiltersSidePanelPage;
};

export const CoreObjectFilterButton = ({
  isFilterActive,
  filtersPage,
}: CoreObjectFilterButtonProps) => {
  const { t } = useLingui();
  const { openCoreObjectFiltersSidePanel } =
    useOpenCoreObjectFiltersSidePanel(filtersPage);

  return (
    <IconButton
      variant="outline"
      color={isFilterActive ? 'accent' : 'neutral'}
      size="sm"
      aria-label={t`Filter`}
      onClick={openCoreObjectFiltersSidePanel}
    >
      <IconFilter />
    </IconButton>
  );
};
