import { DashboardDateFilterChip } from '@/page-layout/dashboard-filters/components/DashboardDateFilterChip';
import { DashboardRelationFilterChip } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterChip';
import { DashboardSelectFilterChip } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterChip';
import { assertUnreachable } from 'twenty-shared/utils';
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
    default:
      return assertUnreachable(filter.type);
  }
};
