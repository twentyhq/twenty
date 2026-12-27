import { DashboardBooleanFilterChip } from '@/page-layout/dashboard-filters/components/DashboardBooleanFilterChip';
import { DashboardDateFilterChip } from '@/page-layout/dashboard-filters/components/DashboardDateFilterChip';
import { DashboardInlineValueFilterChip } from '@/page-layout/dashboard-filters/components/DashboardInlineValueFilterChip';
import { DashboardRelationFilterChip } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterChip';
import { DashboardSelectFilterChip } from '@/page-layout/dashboard-filters/components/DashboardSelectFilterChip';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

type DashboardFilterChipProps = {
  placement: DashboardFilterChipPlacement;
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

export const DashboardFilterChip = ({
  placement,
  filter,
}: DashboardFilterChipProps) => {
  switch (filter.type) {
    case PageLayoutFilterType.DATE:
      return (
        <DashboardDateFilterChip placement={placement} dateFilter={filter} />
      );
    case PageLayoutFilterType.SELECT:
      return (
        <DashboardSelectFilterChip
          placement={placement}
          selectFilter={filter}
        />
      );
    case PageLayoutFilterType.RELATION:
      return (
        <DashboardRelationFilterChip
          placement={placement}
          relationFilter={filter}
        />
      );
    case PageLayoutFilterType.NUMBER:
    case PageLayoutFilterType.TEXT:
      return (
        <DashboardInlineValueFilterChip placement={placement} filter={filter} />
      );
    case PageLayoutFilterType.BOOLEAN:
      return (
        <DashboardBooleanFilterChip
          placement={placement}
          booleanFilter={filter}
        />
      );
    default:
      return null;
  }
};
