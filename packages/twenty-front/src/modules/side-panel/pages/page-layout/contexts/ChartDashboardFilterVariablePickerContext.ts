import { createContext } from 'react';

export const ChartDashboardFilterVariablePickerContext = createContext<{
  recordFilterId: string;
  fieldMetadataId: string;
} | null>(null);
