import { createRequiredContext } from '~/utils/createRequiredContext';

type DashboardFilterVariablePickerContextType = {
  recordFilterId: string;
  fieldMetadataId: string;
};

export const [
  DashboardFilterVariablePickerProvider,
  useDashboardFilterVariablePickerOrThrow,
] = createRequiredContext<DashboardFilterVariablePickerContextType>(
  'DashboardFilterVariablePicker',
);
