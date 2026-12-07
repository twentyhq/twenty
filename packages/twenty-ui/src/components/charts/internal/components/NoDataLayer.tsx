import { useContext } from 'react';

import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { useTheme } from '@ui/theme';

type NoDataLayerProps = {
  innerWidth: number;
  innerHeight: number;
  hasNoData: boolean;
};

export const NoDataLayer = ({
  innerWidth,
  innerHeight,
  hasNoData,
}: NoDataLayerProps) => {
  const theme = useTheme();
  const { emptyLabel } = useContext(ChartLabelsContext);

  if (!hasNoData) {
    return null;
  }

  return (
    <text
      x={innerWidth / 2}
      y={innerHeight / 2}
      textAnchor="middle"
      dominantBaseline="middle"
      fill={theme.font.color.tertiary}
      fontSize={theme.font.size.md}
    >
      {emptyLabel}
    </text>
  );
};
