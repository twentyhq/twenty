import { type LineSeries, type SliceTooltipProps } from '@nivo/line';

export type LineChartTooltipState = {
  slice: SliceTooltipProps<LineSeries>['slice'];
  offsetLeft: number;
  offsetTop: number;
  highlightedSeriesId: string;
};
