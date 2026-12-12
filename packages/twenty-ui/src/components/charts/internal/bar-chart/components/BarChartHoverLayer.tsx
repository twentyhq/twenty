import { BarChartHoverLayerEffect } from '@ui/components/charts/internal/bar-chart/components/BarChartHoverLayerEffect';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import styles from '@ui/components/charts/internal/chart-core/layers/ChartLayers.module.scss';
import { useRef } from 'react';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type BarChartHoverLayerProps = {
  hoveredSlice: BarChartSlice | null;
  chartWidth: number;
  chartHeight: number;
  margins: ChartMargins;
  layout: BarChartLayout;
};

export const BarChartHoverLayer = ({
  hoveredSlice,
  chartWidth,
  chartHeight,
  margins,
  layout,
}: BarChartHoverLayerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  return (
    <>
      <canvas className={styles.canvas} ref={canvasRef} />
      <BarChartHoverLayerEffect
        hoveredSlice={hoveredSlice}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        layout={layout}
        margins={margins}
        canvasRef={canvasRef}
      />
    </>
  );
};
