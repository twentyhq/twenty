import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDashboardFilterIcon = ({
  filter,
  getIcon,
}: {
  filter: Pick<PageLayoutFilter, 'icon' | 'type'>;
  getIcon: (iconKey?: string | null) => IconComponent;
}): IconComponent =>
  isDefined(filter.icon)
    ? getIcon(filter.icon)
    : DASHBOARD_FILTER_TYPE_ICONS[filter.type];
