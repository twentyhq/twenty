import {
  type PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { type PermissionFlagEntity } from 'src/engine/metadata-modules/permission-flag/permission-flag.entity';

export const getRolePermissionFlagUniversalIdentifiers = ({
  rolePermissionFlags,
  permissionFlagById,
}: {
  rolePermissionFlags: { flag: PermissionFlagType; permissionFlagId: string }[];
  permissionFlagById: Map<
    string,
    Pick<PermissionFlagEntity, 'universalIdentifier'>
  >;
}): string[] => [
  ...new Set(
    rolePermissionFlags.map(
      ({ flag, permissionFlagId }) =>
        // The permissionFlag relation is stripped until the 2.6.0 upgrade cursor, so fall back to the legacy flag column
        permissionFlagById.get(permissionFlagId)?.universalIdentifier ??
        SystemPermissionFlag[flag],
    ),
  ),
];
