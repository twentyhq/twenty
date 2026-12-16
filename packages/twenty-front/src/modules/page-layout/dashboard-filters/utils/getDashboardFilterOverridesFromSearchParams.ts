import { PAGE_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageFilterQueryParamKey';
import { pageFilterUrlQueryParamsSchema } from '@/page-layout/dashboard-filters/schemas/pageFilterUrlQueryParamsSchema';
import { isDashboardFilterValueValid } from '@/page-layout/dashboard-filters/utils/isDashboardFilterValueValid';
import qs from 'qs';
import { type ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

export const getDashboardFilterOverridesFromSearchParams = ({
  searchParams,
  filters,
}: {
  searchParams: URLSearchParams;
  filters: Pick<PageLayoutFilter, 'id' | 'type'>[];
}): Partial<Record<string, PageLayoutFilterDefaultValue>> => {
  const queryParamsValidation = pageFilterUrlQueryParamsSchema.safeParse(
    qs.parse(searchParams.toString()),
  );

  if (!queryParamsValidation.success) {
    return {};
  }

  const valueByOperandByFilterId =
    queryParamsValidation.data[PAGE_FILTER_QUERY_PARAM_KEY] ?? {};

  return Object.fromEntries(
    filters.flatMap(({ id, type }) => {
      const operandEntries = Object.entries(valueByOperandByFilterId[id] ?? {});

      if (operandEntries.length !== 1) {
        return [];
      }

      const [[operand, value]] = operandEntries;

      if (!isDefined(value)) {
        return [];
      }

      const filterValue = { operand: operand as ViewFilterOperand, value };

      return isDashboardFilterValueValid({ type, value: filterValue })
        ? [[id, filterValue]]
        : [];
    }),
  );
};
