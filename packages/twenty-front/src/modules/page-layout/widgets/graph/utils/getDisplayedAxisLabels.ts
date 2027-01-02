import { AxisNameDisplay } from '~/generated-metadata/graphql';

export const getDisplayedAxisLabels = ({
  axisNameDisplay,
  xAxisLabel,
  yAxisLabel,
}: {
  axisNameDisplay: AxisNameDisplay | null | undefined;
  xAxisLabel: string;
  yAxisLabel: string;
}) => ({
  xAxisLabel:
    axisNameDisplay === AxisNameDisplay.X ||
    axisNameDisplay === AxisNameDisplay.BOTH
      ? xAxisLabel
      : undefined,
  yAxisLabel:
    axisNameDisplay === AxisNameDisplay.Y ||
    axisNameDisplay === AxisNameDisplay.BOTH
      ? yAxisLabel
      : undefined,
});
