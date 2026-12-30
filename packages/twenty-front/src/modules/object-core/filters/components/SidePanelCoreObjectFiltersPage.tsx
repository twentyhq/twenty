import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { CoreObjectFiltersBuilder } from '@/object-core/filters/components/CoreObjectFiltersBuilder';
import { type CoreObjectFilterField } from '@/object-core/filters/types/CoreObjectFilterField';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { type State } from '@/ui/utilities/state/jotai/types/State';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

const StyledPageContainer = styled.div`
  display: flex;
  flex-direction: column;
  padding: ${themeCssVariables.spacing[2]};
`;

type SidePanelCoreObjectFiltersPageProps = {
  instanceId: string;
  filterFields: CoreObjectFilterField[];
  filterSettingsState: State<FilterSettings>;
};

export const SidePanelCoreObjectFiltersPage = ({
  instanceId,
  filterFields,
  filterSettingsState,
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
