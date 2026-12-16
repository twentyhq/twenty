import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { PAGE_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageFilterQueryParamKey';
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
      ([key]) => !key.startsWith(`${PAGE_FILTER_QUERY_PARAM_KEY}[`),
    ),
  );

  for (const [filterId, override] of Object.entries(overrides)) {
    if (isDefined(override)) {
      nextSearchParams.append(
        `${PAGE_FILTER_QUERY_PARAM_KEY}[${filterId}][${override.operand}]`,
        override.value,
      );
    }
  }

  return nextSearchParams;
};
