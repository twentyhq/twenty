import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY } from '@/page-layout/dashboard-filters/constants/PageLayoutFilterQueryParamKey';
import { pageLayoutFilterUrlQueryParamsSchema } from '@/page-layout/dashboard-filters/schemas/pageLayoutFilterUrlQueryParamsSchema';
import { pageLayoutFilterUrlValueSchema } from '@/page-layout/dashboard-filters/schemas/pageLayoutFilterUrlValueSchema';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import qs from 'qs';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import {
  getPageLayoutFilterOperands,
  getPageLayoutFilterValueIssue,
  isDefined,
} from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardFilterOverridesFromSearchParams = ({
  searchParams,
  filters,
  objectMetadataItemsById,
}: {
  searchParams: URLSearchParams;
  filters: Pick<PageLayoutFilter, 'id' | 'type' | 'targetObjectMetadataId'>[];
  objectMetadataItemsById: ReadonlyMap<
    string,
    Pick<EnrichedObjectMetadataItem, 'nameSingular'>
  >;
}): DashboardFilterOverrides => {
  const urlValueByFilterId =
    pageLayoutFilterUrlQueryParamsSchema.safeParse(
      qs.parse(searchParams.toString()),
    ).data?.[PAGE_LAYOUT_FILTER_QUERY_PARAM_KEY] ?? {};

  return Object.fromEntries(
    filters.flatMap(({ id, type, targetObjectMetadataId }) => {
      const valueByOperand = pageLayoutFilterUrlValueSchema.safeParse(
        urlValueByFilterId[id],
      ).data;

      if (!isDefined(valueByOperand)) {
        return [];
      }

      const filterValues = getPageLayoutFilterOperands(type).flatMap(
        (operand) => {
          const value = valueByOperand[operand];

          return isDefined(value) ? [{ operand, value }] : [];
        },
      );

      if (filterValues.length !== 1) {
        return [];
      }

      const [filterValue] = filterValues;
      const targetObjectMetadataItem = isDefined(targetObjectMetadataId)
        ? objectMetadataItemsById.get(targetObjectMetadataId)
        : undefined;

      const issue = getPageLayoutFilterValueIssue({
        type,
        filterValue,
        isTargetObjectWorkspaceMember: isDefined(targetObjectMetadataItem)
          ? targetObjectMetadataItem.nameSingular ===
            StandardObjectNameSingular.WorkspaceMember
          : undefined,
      });

      return isDefined(issue) ? [] : [[id, filterValue]];
    }),
  );
};
