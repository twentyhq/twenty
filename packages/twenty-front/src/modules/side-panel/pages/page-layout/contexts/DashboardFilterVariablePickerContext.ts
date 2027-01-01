import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { createRequiredContext } from '~/utils/createRequiredContext';

type DashboardFilterVariablePickerContextType = {
  recordFilterId: string;
  bindingField: DashboardFilterBindingField;
};

export const [
  DashboardFilterVariablePickerProvider,
  useDashboardFilterVariablePickerOrThrow,
] = createRequiredContext<DashboardFilterVariablePickerContextType>(
  'DashboardFilterVariablePicker',
);
