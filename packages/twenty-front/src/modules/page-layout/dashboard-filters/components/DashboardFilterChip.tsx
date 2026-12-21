import { DashboardBooleanFilterChip } from '@/page-layout/dashboard-filters/components/DashboardBooleanFilterChip';
import { DashboardDateFilterChip } from '@/page-layout/dashboard-filters/components/DashboardDateFilterChip';
import { DashboardInlineValueFilterChip } from '@/page-layout/dashboard-filters/components/DashboardInlineValueFilterChip';
import { DashboardRelationFilterChip } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterChip';
import { DashboardSelectFilterChip } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterChip';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

type DashboardFilterChipProps = {
  filter: Pick<
    PageLayoutFilter,
    | 'id'
    | 'type'
    | 'label'
    | 'icon'
    | 'fieldMetadataId'
    | 'targetObjectMetadataId'
    | 'bindings'
    | 'defaultValue'
  >;
};

export const DashboardFilterChip = ({ filter }: DashboardFilterChipProps) => {
  switch (filter.type) {
    case PageLayoutFilterType.DATE:
      return <DashboardDateFilterChip dateFilter={filter} />;
    case PageLayoutFilterType.SELECT:
      return <DashboardSelectFilterChip selectFilter={filter} />;
    case PageLayoutFilterType.RELATION:
      return <DashboardRelationFilterChip relationFilter={filter} />;
    case PageLayoutFilterType.NUMBER:
    case PageLayoutFilterType.TEXT:
      return <DashboardInlineValueFilterChip filter={filter} />;
    case PageLayoutFilterType.BOOLEAN:
      return <DashboardBooleanFilterChip booleanFilter={filter} />;
    default:
      return null;
  }
};
