import { useMemo } from 'react';

import { PIE_CHART_LABEL_SKIP_ANGLE_DEGREES } from '@ui/components/charts/internal/pie-chart/constants/PieChartLabelSkipAngleDegrees';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';
import { getPieChartArcLinkLabel } from '@ui/components/charts/internal/pie-chart/utils/getPieChartArcLinkLabel';
import { getPieChartLabelLayout } from '@ui/components/charts/internal/pie-chart/utils/getPieChartLabelLayout';
import { measurePieChartLabelWidths } from '@ui/components/charts/internal/pie-chart/utils/measurePieChartLabelWidths';
import { truncatePieChartLabel } from '@ui/components/charts/internal/pie-chart/utils/truncatePieChartLabel';

type UsePieChartArcLinkLabelsProps = {
  enrichedData: PieChartEnrichedData[];
  formatValue: (value: number) => string;
  showCategoryLabels: boolean;
  showValueLabels: boolean;
  plotElement: HTMLElement | null;
  plotWidth: number;
  plotHeight: number;
};

export const usePieChartArcLinkLabels = ({
  enrichedData,
  formatValue,
  showCategoryLabels,
  showValueLabels,
  plotElement,
  plotWidth,
  plotHeight,
}: UsePieChartArcLinkLabelsProps) => {
  const isEnabled = showCategoryLabels || showValueLabels;
  const labels = (isEnabled ? enrichedData : []).flatMap((item, index) => {
    if (item.percentage * 3.6 < PIE_CHART_LABEL_SKIP_ANGLE_DEGREES) {
      return [];
    }

    const precedingPercentage = enrichedData
      .slice(0, index)
      .reduce((sum, { percentage }) => sum + percentage, 0);

    return [
      {
        key: item.key,
        label: getPieChartArcLinkLabel({
          item,
          formatValue,
          showCategoryLabels,
          showValueLabels,
        }),
        midAngle:
          ((precedingPercentage + item.percentage / 2) / 100) * 2 * Math.PI,
      },
    ];
  });

  // Callers often pass an inline formatValue, so measure only when the texts change.
  const serializedLabels = JSON.stringify(labels);

  const measuredLabels = useMemo(() => {
    const parsedLabels: typeof labels = JSON.parse(serializedLabels);
    const widths = measurePieChartLabelWidths({
      container: plotElement,
      labels: parsedLabels.map(({ label }) => label),
    });

    return parsedLabels.map((parsedLabel, index) => ({
      ...parsedLabel,
      width: widths[index] ?? 0,
    }));
  }, [serializedLabels, plotElement]);

  return useMemo(() => {
    const { margin, getMaxLabelWidth } = getPieChartLabelLayout({
      labelWidths: measuredLabels.map(({ width }) => width),
      plotWidth,
      plotHeight,
    });

    const labelByKey = new Map(
      measuredLabels.map(({ key, label, width, midAngle }) => [
        key,
        truncatePieChartLabel({
          label,
          labelWidth: width,
          maxLabelWidth: getMaxLabelWidth(midAngle),
        }),
      ]),
    );

    return { margin, labelByKey };
  }, [measuredLabels, plotWidth, plotHeight]);
};
