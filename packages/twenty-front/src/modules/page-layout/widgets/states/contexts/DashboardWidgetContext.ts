import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { createContext } from 'react';

export const DashboardWidgetContext = createContext<PageLayoutWidget | null>(
  null,
);
