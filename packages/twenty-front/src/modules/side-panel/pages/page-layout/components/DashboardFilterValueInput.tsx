import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { DashboardFilterVariablePicker } from '@/side-panel/pages/page-layout/components/DashboardFilterVariablePicker';
import { DashboardFilterVariablePickerProvider } from '@/side-panel/pages/page-layout/contexts/DashboardFilterVariablePickerContext';
import { useContext } from 'react';

type DashboardFilterValueInputProps = {
  recordFilterId: string;
  fieldMetadataId: string;
};

export const DashboardFilterValueInput = ({
  recordFilterId,
  fieldMetadataId,
}: DashboardFilterValueInputProps) => {
  const advancedFilterContext = useContext(AdvancedFilterContext);

  return (
    <AdvancedFilterContext.Provider
      value={{
        ...advancedFilterContext,
        VariablePicker: DashboardFilterVariablePicker,
      }}
    >
      <DashboardFilterVariablePickerProvider
        value={{ recordFilterId, fieldMetadataId }}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </DashboardFilterVariablePickerProvider>
    </AdvancedFilterContext.Provider>
  );
};
