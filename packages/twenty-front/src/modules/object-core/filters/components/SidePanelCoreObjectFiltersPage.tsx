import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { CoreObjectFiltersBuilder } from '@/object-core/filters/components/CoreObjectFiltersBuilder';
import { type CoreObjectFilters } from '@/object-core/filters/types/CoreObjectFilters';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

const StyledPageContainer = styled.div`
  display: flex;
  flex-direction: column;
  padding: ${themeCssVariables.spacing[2]};
`;

type SidePanelCoreObjectFiltersPageProps = {
  filters: CoreObjectFilters;
};

export const SidePanelCoreObjectFiltersPage = ({
  filters: { instanceId, filterFields, filterSettingsState },
}: SidePanelCoreObjectFiltersPageProps) => {
  const [filterSettings, setFilterSettings] = useAtomState(filterSettingsState);

  return (
    <StyledPageContainer>
      <CoreObjectFiltersBuilder
        instanceId={instanceId}
        filterFields={filterFields}
        defaultValue={filterSettings}
        onFilterSettingsUpdate={setFilterSettings}
      />
    </StyledPageContainer>
  );
};
