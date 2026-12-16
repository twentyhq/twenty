import { isDefined } from 'twenty-shared/utils';

import { type CurrentUser } from '@/auth/states/currentUserState';
import { type SettingsRequiredAccess } from '@/settings/types/SettingsRequiredAccess';
import { type PermissionFlagType } from '~/generated-metadata/graphql';

export const hasSettingsRequiredAccess = ({
  requiredAccess,
  permissionFlagMap,
  currentUser,
}: {
  requiredAccess?: SettingsRequiredAccess;
  permissionFlagMap: Record<PermissionFlagType, boolean>;
  currentUser: Pick<
    CurrentUser,
    'canAccessFullAdminPanel' | 'canImpersonate'
  > | null;
}) => {
  if (!isDefined(requiredAccess)) {
    return true;
  }

  if ('permissionFlag' in requiredAccess) {
    return permissionFlagMap[requiredAccess.permissionFlag];
  }

  return currentUser?.[requiredAccess.serverAdminPermission] ?? false;
};
