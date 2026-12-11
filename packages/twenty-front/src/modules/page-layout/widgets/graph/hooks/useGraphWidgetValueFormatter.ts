import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import {
  formatGraphValue,
  type GraphValueFormatOptions,
} from '@/page-layout/widgets/graph/utils/graphFormatters';
import { useCallback } from 'react';
import { type ChartValueFormatter } from 'twenty-ui/components/charts';

type GraphWidgetValueFormatterOptions = Omit<
  GraphValueFormatOptions,
  'formatNumberFn'
> & {
  axisDisplayType?: GraphValueFormatOptions['displayType'];
  tooltipDisplayType?: GraphValueFormatOptions['displayType'];
};

export const useGraphWidgetValueFormatter = ({
  displayType,
  axisDisplayType,
  tooltipDisplayType,
  decimals,
  prefix,
  suffix,
  customFormatter,
}: GraphWidgetValueFormatterOptions): ChartValueFormatter => {
  const { formatNumber } = useNumberFormat();

  return useCallback<ChartValueFormatter>(
    (value, context) =>
      formatGraphValue(value, {
        displayType:
          context === 'axis'
            ? (axisDisplayType ?? displayType)
            : context === 'tooltip'
              ? (tooltipDisplayType ?? displayType)
              : displayType,
        decimals,
        prefix,
        suffix,
        customFormatter,
        formatNumberFn: formatNumber,
      }),
    [
      axisDisplayType,
      customFormatter,
      decimals,
      displayType,
      formatNumber,
      prefix,
      suffix,
      tooltipDisplayType,
    ],
  );
};
