import { PIE_CHART_LABEL_FALLBACK_CHARACTER_WIDTH_PX } from '@ui/components/charts/internal/pie-chart/constants/PieChartLabelLayout';
import { themeCssVariables } from '@ui/theme';
import { isDefined } from '@ui/utilities/utils/isDefined';

type MeasurePieChartLabelWidthsParams = {
  container: HTMLElement | null;
  labels: string[];
};

export const measurePieChartLabelWidths = ({
  container,
  labels,
}: MeasurePieChartLabelWidthsParams): number[] => {
  const measuringElement = globalThis.document?.createElement('span');

  if (!isDefined(container) || !isDefined(measuringElement)) {
    return labels.map(
      (label) => label.length * PIE_CHART_LABEL_FALLBACK_CHARACTER_WIDTH_PX,
    );
  }

  // Same font as the nivo labels, so theme variables resolve as they do there.
  Object.assign(measuringElement.style, {
    position: 'absolute',
    visibility: 'hidden',
    whiteSpace: 'pre',
    fontSize: themeCssVariables.font.size.sm,
    fontWeight: themeCssVariables.font.weight.medium,
  });
  container.appendChild(measuringElement);

  const widths = labels.map((label) => {
    measuringElement.textContent = label;
    const measuredWidth = measuringElement.getBoundingClientRect().width;

    return measuredWidth > 0
      ? measuredWidth
      : label.length * PIE_CHART_LABEL_FALLBACK_CHARACTER_WIDTH_PX;
  });

  measuringElement.remove();

  return widths;
};
