import { createRequiredContext } from '~/utils/createRequiredContext';

type ChartDashboardFilterVariablePickerContextType = {
  recordFilterId: string;
  fieldMetadataId: string;
};

export const [
  ChartDashboardFilterVariablePickerProvider,
  useChartDashboardFilterVariablePickerOrThrow,
] = createRequiredContext<ChartDashboardFilterVariablePickerContextType>(
  'ChartDashboardFilterVariablePicker',
);
