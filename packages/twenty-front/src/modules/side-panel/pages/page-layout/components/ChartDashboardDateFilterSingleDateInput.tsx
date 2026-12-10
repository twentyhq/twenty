import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { ChartDashboardDateFilterVariablePicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterVariablePicker';
import { ChartDashboardDateFilterVariablePickerContext } from '@/side-panel/pages/page-layout/contexts/ChartDashboardDateFilterVariablePickerContext';
import { useContext } from 'react';

type ChartDashboardDateFilterSingleDateInputProps = {
  recordFilterId: string;
  fieldMetadataId: string;
};

export const ChartDashboardDateFilterSingleDateInput = ({
  recordFilterId,
  fieldMetadataId,
}: ChartDashboardDateFilterSingleDateInputProps) => {
  const advancedFilterContext = useContext(AdvancedFilterContext);

  return (
    <AdvancedFilterContext.Provider
      value={{
        ...advancedFilterContext,
        VariablePicker: ChartDashboardDateFilterVariablePicker,
      }}
    >
      <ChartDashboardDateFilterVariablePickerContext.Provider
        value={{ recordFilterId, fieldMetadataId }}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </ChartDashboardDateFilterVariablePickerContext.Provider>
    </AdvancedFilterContext.Provider>
  );
};
