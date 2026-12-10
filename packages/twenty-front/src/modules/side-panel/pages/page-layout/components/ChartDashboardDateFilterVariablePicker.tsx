import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { ChartDashboardDateFilterVariablePickerContext } from '@/side-panel/pages/page-layout/contexts/ChartDashboardDateFilterVariablePickerContext';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const ChartDashboardDateFilterVariablePicker: VariablePickerComponent =
  () => {
    const pickerContext = useContext(
      ChartDashboardDateFilterVariablePickerContext,
    );

    if (!isDefined(pickerContext)) {
      return null;
    }

    const { recordFilterId, fieldMetadataId } = pickerContext;

    return (
      <ChartDashboardDateFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
        fieldMetadataId={fieldMetadataId}
        recordFilterId={recordFilterId}
        isAttachedToInput
      />
    );
  };
