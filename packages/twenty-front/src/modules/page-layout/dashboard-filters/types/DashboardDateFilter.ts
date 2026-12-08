import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';
import {
  type PageLayoutFilter,
  type PageLayoutFilterBinding,
} from '~/generated-metadata/graphql';

export type DashboardDateFilter = Pick<PageLayoutFilter, 'id' | 'label'> & {
  icon: string | null;
  bindings: Pick<
    PageLayoutFilterBinding,
    'pageLayoutWidgetId' | 'fieldMetadataId'
  >[];
  value: DashboardDateFilterValue | null;
};
