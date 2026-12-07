import { BarChartBaseLayerEffect } from '@ui/components/charts/internal/bar-chart/components/BarChartBaseLayerEffect';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import styles from '@ui/components/charts/internal/chart-core/layers/ChartLayers.module.scss';
import { useRef } from 'react';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type BarChartBaseLayerProps = {
  bars: BarPosition[];
  chartWidth: number;
  chartHeight: number;
  margins: ChartMargins;
  layout: BarChartLayout;
  valueDomain: { min: number; max: number };
  valueTickValues: number[];
  showGrid: boolean;
  highlightedLegendId: string | null;
  allowDataTransitions: boolean;
};

export const BarChartBaseLayer = ({
  bars,
  chartWidth,
  chartHeight,
  margins,
  layout,
  valueDomain,
  valueTickValues,
  showGrid,
  highlightedLegendId,
  allowDataTransitions,
}: BarChartBaseLayerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  return (
    <>
      <canvas className={styles.passiveCanvas} ref={canvasRef} />
      <BarChartBaseLayerEffect
        bars={bars}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        layout={layout}
        margins={margins}
        valueDomain={valueDomain}
        valueTickValues={valueTickValues}
        showGrid={showGrid}
        highlightedLegendId={highlightedLegendId}
        allowDataTransitions={allowDataTransitions}
        canvasRef={canvasRef}
      />
    </>
  );
};
