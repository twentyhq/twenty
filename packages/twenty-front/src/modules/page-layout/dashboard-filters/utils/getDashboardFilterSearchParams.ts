import { PAGE_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageFilterQueryParamKey';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const getDashboardFilterSearchParams = ({
  searchParams,
  overrides,
}: {
  searchParams: URLSearchParams;
  overrides: Partial<Record<string, PageLayoutFilterDefaultValue>>;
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
