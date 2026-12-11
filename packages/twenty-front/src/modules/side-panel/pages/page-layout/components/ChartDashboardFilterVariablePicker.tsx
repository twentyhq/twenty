import { ChartDashboardFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterPicker';
import { useChartDashboardFilterVariablePickerOrThrow } from '@/side-panel/pages/page-layout/contexts/ChartDashboardFilterVariablePickerContext';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';

export const ChartDashboardFilterVariablePicker: VariablePickerComponent =
  () => {
    const { recordFilterId, fieldMetadataId } =
      useChartDashboardFilterVariablePickerOrThrow();

    return (
      <ChartDashboardFilterPicker
        dropdownId={`chart-dashboard-filter-${recordFilterId}`}
        fieldMetadataId={fieldMetadataId}
        recordFilterId={recordFilterId}
        isAttachedToInput
      />
    );
  };
