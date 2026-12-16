import { isPageLayoutFilterSearchParamKey } from '@/page-layout/dashboard-filters/utils/isPageLayoutFilterSearchParamKey';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageLayoutFilterQueryParamKey';
import { isDefined } from 'twenty-shared/utils';

export const getDashboardFilterSearchParams = ({
  searchParams,
  overrides,
}: {
  searchParams: URLSearchParams;
  overrides: DashboardFilterOverrides;
}): URLSearchParams => {
  const nextSearchParams = new URLSearchParams(
    [...searchParams.entries()].filter(
      ([key]) => !isPageLayoutFilterSearchParamKey(key),
    ),
  );

  for (const [filterId, override] of Object.entries(overrides)) {
    if (isDefined(override)) {
      nextSearchParams.append(
        `${PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY}[${filterId}][${override.operand}]`,
        override.value,
      );
    }
  }

  return nextSearchParams;
};
