import {
  type IconComponent,
  IconCalendarEvent,
  IconNumbers,
  IconRelationManyToOne,
  IconSquareCheck,
  IconTag,
  IconTypography,
} from 'twenty-ui/icon';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

export const DASHBOARD_FILTER_TYPE_ICONS: Record<
  PageLayoutFilterType,
  IconComponent
> = {
  [PageLayoutFilterType.DATE]: IconCalendarEvent,
  [PageLayoutFilterType.SELECT]: IconTag,
  [PageLayoutFilterType.RELATION]: IconRelationManyToOne,
  [PageLayoutFilterType.NUMBER]: IconNumbers,
  [PageLayoutFilterType.TEXT]: IconTypography,
  [PageLayoutFilterType.BOOLEAN]: IconSquareCheck,
};
