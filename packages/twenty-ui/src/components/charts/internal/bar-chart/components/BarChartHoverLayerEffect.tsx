import { CHART_CORE_CONSTANTS } from '@ui/components/charts/internal/chart-core/constants/ChartCoreConstants';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { renderSliceHighlight } from '@ui/components/charts/internal/bar-chart/utils/renderSliceHighlight';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { type RefObject, useEffect, useState } from 'react';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';
import { useTheme } from '@ui/theme';

type BarChartHoverLayerEffectProps = {
  hoveredSlice: BarChartSlice | null;
  chartWidth: number;
  chartHeight: number;
  margins: ChartMargins;
  layout: BarChartLayout;
  canvasRef: RefObject<HTMLCanvasElement | null>;
};

export const BarChartHoverLayerEffect = ({
  hoveredSlice,
  chartWidth,
  chartHeight,
  margins,
  layout,
  canvasRef,
}: BarChartHoverLayerEffectProps) => {
  const theme = useTheme();

  const [dpr] = useState<number>(
    () =>
      (typeof window !== 'undefined' ? window.devicePixelRatio : undefined) ||
      CHART_CORE_CONSTANTS.DEFAULT_DEVICE_PIXEL_RATIO,
  );

  const isVertical = layout === 'vertical';
  const highlightColor = theme.background.transparent.medium;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    if (chartWidth <= 0 || chartHeight <= 0) {
      return;
    }

    canvas.width = chartWidth * dpr;
    canvas.height = chartHeight * dpr;
    canvas.style.width = `${chartWidth}px`;
    canvas.style.height = `${chartHeight}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, chartWidth, chartHeight);

    if (!hoveredSlice) {
      return;
    }

    ctx.save();
    ctx.translate(margins.left, margins.top);

    const innerWidth = chartWidth - margins.left - margins.right;
    const innerHeight = chartHeight - margins.top - margins.bottom;

    renderSliceHighlight({
      ctx,
      slice: hoveredSlice,
      innerWidth,
      innerHeight,
      isVertical,
      highlightColor,
    });

    ctx.restore();
  }, [
    hoveredSlice,
    chartWidth,
    chartHeight,
    margins.left,
    margins.right,
    margins.top,
    margins.bottom,
    isVertical,
    highlightColor,
    dpr,
    canvasRef,
  ]);

  return null;
};
