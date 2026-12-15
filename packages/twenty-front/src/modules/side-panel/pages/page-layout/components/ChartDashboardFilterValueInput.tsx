import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { ChartDashboardFilterVariablePicker } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterVariablePicker';
import { ChartDashboardFilterVariablePickerProvider } from '@/side-panel/pages/page-layout/contexts/ChartDashboardFilterVariablePickerContext';
import { useContext } from 'react';

type ChartDashboardFilterValueInputProps = {
  recordFilterId: string;
  fieldMetadataId: string;
};

export const ChartDashboardFilterValueInput = ({
  recordFilterId,
  fieldMetadataId,
}: ChartDashboardFilterValueInputProps) => {
  const advancedFilterContext = useContext(AdvancedFilterContext);

  return (
    <AdvancedFilterContext.Provider
      value={{
        ...advancedFilterContext,
        VariablePicker: ChartDashboardFilterVariablePicker,
      }}
    >
      <ChartDashboardFilterVariablePickerProvider
        value={{ recordFilterId, fieldMetadataId }}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </ChartDashboardFilterVariablePickerProvider>
    </AdvancedFilterContext.Provider>
  );
};
