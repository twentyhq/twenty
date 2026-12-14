import { useLingui } from '@lingui/react/macro';

export const useGraphWidgetChartLabels = () => {
  const { t } = useLingui();

  return {
    emptyLabel: t`No data`,
    clickHintLabel: t`Click to see data`,
    previousLabel: t`Previous`,
    nextLabel: t`Next`,
  };
};
