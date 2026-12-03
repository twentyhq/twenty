import { FeatureFlagKey } from 'twenty-shared/types';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-write-access-policy.constant';

export const NAVIGATION_MENU_HOME_RESET_ACCESS_POLICY: AccessPolicy = {
  ...NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY,
  requiredFeatureFlags: [FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED],
};
