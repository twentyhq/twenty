import { DashboardPageLayoutEditModeProvider } from '@/page-layout/components/DashboardPageLayoutEditModeProvider';
import { DashboardFilterChip } from '@/page-layout/dashboard-filters/components/DashboardFilterChip';
import { DashboardFilterChipPlacementContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterChipPlacementContext';
import { DashboardFilterValueChangeContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValueChangeContext';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

type DashboardFilterDefaultValueInputProps = {
  filter: PageLayoutFilter;
  onChange?: (value: PageLayoutFilterDefaultValue) => void;
};

export const DashboardFilterDefaultValueInput = ({
  filter,
  onChange,
}: DashboardFilterDefaultValueInputProps) => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();

  return (
    <PageLayoutComponentInstanceContext.Provider
      value={{ instanceId: pageLayoutId }}
    >
      <DashboardPageLayoutEditModeProvider pageLayoutId={pageLayoutId}>
        <DashboardFilterChipPlacementContext.Provider value="settings">
          <DashboardFilterValueChangeContext.Provider value={onChange}>
            <DashboardFilterChip filter={filter} />
          </DashboardFilterValueChangeContext.Provider>
        </DashboardFilterChipPlacementContext.Provider>
      </DashboardPageLayoutEditModeProvider>
    </PageLayoutComponentInstanceContext.Provider>
  );
};
