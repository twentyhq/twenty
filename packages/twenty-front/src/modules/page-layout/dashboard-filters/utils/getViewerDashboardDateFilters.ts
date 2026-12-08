import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { isUndefined } from '@sniptt/guards';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

export const getViewerDashboardDateFilters = ({
  filters,
  overrides,
}: {
  filters: Pick<
    PageLayoutFilter,
    'id' | 'label' | 'icon' | 'type' | 'position' | 'bindings' | 'defaultValue'
  >[];
  overrides: DashboardFilterOverrides;
}): DashboardDateFilter[] =>
  filters
    .filter(({ type }) => type === PageLayoutFilterType.DATE)
    .toSorted((first, second) => first.position - second.position)
    .map(({ id, label, icon, bindings, defaultValue }) => {
      const override = overrides[id];

      return {
        id,
        label,
        icon: icon ?? null,
        bindings: bindings.map(({ pageLayoutWidgetId, fieldMetadataId }) => ({
          pageLayoutWidgetId,
          fieldMetadataId,
        })),
        value: isUndefined(override) ? (defaultValue ?? null) : override,
      };
    });
