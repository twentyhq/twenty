import {
  type IconComponent,
  IconCommand,
  IconCompass,
  IconLayoutGridAdd,
  IconPerspective,
} from 'twenty-ui/icon';

import { type RoleVisibilityItemKind } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityItemKind';

export const ROLE_VISIBILITY_ITEM_KIND_ICONS: Record<
  RoleVisibilityItemKind,
  IconComponent
> = {
  commandMenuItem: IconCommand,
  navigationMenuItem: IconCompass,
  pageLayoutTab: IconPerspective,
  pageLayoutWidget: IconLayoutGridAdd,
};
