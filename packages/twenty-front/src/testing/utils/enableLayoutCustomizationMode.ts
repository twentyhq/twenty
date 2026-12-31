import { type createStore } from 'jotai';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const enableLayoutCustomizationMode = (
  store: ReturnType<typeof createStore>,
  permissionFlags: PermissionFlagType[] = [
    PermissionFlagType.NAVIGATION_UPDATE,
    PermissionFlagType.RECORD_LAYOUT_UPDATE,
  ],
) => {
  store.set(currentUserWorkspaceState.atom, {
    permissionFlags,
    twoFactorAuthenticationMethodSummary: [],
    isImpersonating: false,
    objectRecordsPermissions: [],
  });
  store.set(isLayoutCustomizationModeEnabledState.atom, true);
};
