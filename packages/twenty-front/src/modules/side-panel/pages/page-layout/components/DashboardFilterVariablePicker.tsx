import { DashboardFilterPicker } from '@/side-panel/pages/page-layout/components/DashboardFilterPicker';
import { useDashboardFilterVariablePickerOrThrow } from '@/side-panel/pages/page-layout/contexts/DashboardFilterVariablePickerContext';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';

export const DashboardFilterVariablePicker: VariablePickerComponent = () => {
  const { recordFilterId, fieldMetadataId } =
    useDashboardFilterVariablePickerOrThrow();

  return (
    <DashboardFilterPicker
      dropdownId={`dashboard-filter-rule-${recordFilterId}`}
      fieldMetadataId={fieldMetadataId}
      recordFilterId={recordFilterId}
      isAttachedToInput
    />
  );
};
