import { createContext } from 'react';

export type DashboardFilterChipPlacement = 'bar' | 'settings';

export const DashboardFilterChipPlacementContext =
  createContext<DashboardFilterChipPlacement>('bar');
