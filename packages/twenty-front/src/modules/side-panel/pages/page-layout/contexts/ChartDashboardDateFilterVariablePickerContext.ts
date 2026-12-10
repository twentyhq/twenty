import { createContext } from 'react';

export const ChartDashboardDateFilterVariablePickerContext = createContext<{
  recordFilterId: string;
  fieldMetadataId: string;
} | null>(null);
