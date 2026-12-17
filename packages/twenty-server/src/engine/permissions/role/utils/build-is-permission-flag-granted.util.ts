import { type PermissionFlagType } from 'twenty-shared/constants';

import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { isPermissionFlagGrantedByGrants } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-grants.util';
import { toSystemPermissionFlagReference } from 'src/engine/permissions/role/utils/to-system-permission-flag-reference.util';

export const buildIsPermissionFlagGranted = ({
  role,
  permissionFlagUniversalIdentifiers,
}: {
  role: Pick<FlatRole, 'canUpdateAllSettings' | 'canAccessAllTools'>;
  permissionFlagUniversalIdentifiers: Iterable<string>;
}): ((permissionFlag: PermissionFlagType) => boolean) => {
  const permissionFlagGrants = {
    canUpdateAllSettings: role.canUpdateAllSettings,
    canAccessAllTools: role.canAccessAllTools,
    permissionFlagUniversalIdentifiers: [
      ...new Set(permissionFlagUniversalIdentifiers),
    ],
  };

  return (permissionFlag) =>
    isPermissionFlagGrantedByGrants({
      permissionFlagGrants,
      permissionFlag: toSystemPermissionFlagReference(permissionFlag),
    });
};
