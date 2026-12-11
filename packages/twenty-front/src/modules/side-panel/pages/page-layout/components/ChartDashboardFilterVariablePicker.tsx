import { ChartDashboardFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterPicker';
import { ChartDashboardFilterVariablePickerContext } from '@/side-panel/pages/page-layout/contexts/ChartDashboardFilterVariablePickerContext';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const ChartDashboardFilterVariablePicker: VariablePickerComponent =
  () => {
    const pickerContext = useContext(
      ChartDashboardFilterVariablePickerContext,
    );

    if (!isDefined(pickerContext)) {
      return null;
    }

    const { recordFilterId, fieldMetadataId } = pickerContext;

    return (
      <ChartDashboardFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
        fieldMetadataId={fieldMetadataId}
        recordFilterId={recordFilterId}
        isAttachedToInput
      />
    );
  };
