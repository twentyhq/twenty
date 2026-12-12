// A MIN or MAX of a date field is an ISO date string; every other aggregate is a number
export type AggregateChartValue = number | string | null;

export type AggregateChartData = {
  value: AggregateChartValue;
  ratio?: { numeratorCount: number; denominatorCount: number };
};
