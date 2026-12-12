import { type ChartLabels } from '@ui/components/charts/internal/types/ChartLabels';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

export const DEFAULT_CHART_LABELS: ChartLabels = {
  emptyLabel: doNotTranslate('No data'),
  clickHintLabel: doNotTranslate('Click to see data'),
  previousLabel: doNotTranslate('Previous'),
  nextLabel: doNotTranslate('Next'),
};
