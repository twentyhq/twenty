import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { DashboardFilterVariablePicker } from '@/side-panel/pages/page-layout/components/DashboardFilterVariablePicker';
import { DashboardFilterVariablePickerProvider } from '@/side-panel/pages/page-layout/contexts/DashboardFilterVariablePickerContext';
import { useContext } from 'react';

type DashboardFilterValueInputProps = {
  recordFilterId: string;
  bindingField: DashboardFilterBindingField;
};

export const DashboardFilterValueInput = ({
  recordFilterId,
  bindingField,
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
        value={{ recordFilterId, bindingField }}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </DashboardFilterVariablePickerProvider>
    </AdvancedFilterContext.Provider>
  );
};
