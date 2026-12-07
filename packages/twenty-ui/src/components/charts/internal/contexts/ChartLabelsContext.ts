import { createContext } from 'react';

import { DEFAULT_CHART_LABELS } from '@ui/components/charts/internal/constants/DefaultChartLabels';
import { type ChartLabels } from '@ui/components/charts/internal/types/ChartLabels';

export const ChartLabelsContext =
  createContext<ChartLabels>(DEFAULT_CHART_LABELS);
