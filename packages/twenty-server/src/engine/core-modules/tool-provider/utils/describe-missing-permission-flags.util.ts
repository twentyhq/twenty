import { type PermissionFlagType } from 'twenty-shared/constants';

import { STANDARD_PERMISSION_FLAG_DEFINITIONS } from 'src/engine/metadata-modules/permission-flag/constants/standard-permission-flag-definitions.constant';

const findPermissionFlagLabel = (permissionFlag: PermissionFlagType): string =>
  STANDARD_PERMISSION_FLAG_DEFINITIONS.find(({ key }) => key === permissionFlag)
    ?.label ?? permissionFlag;

export const describeMissingPermissionFlags = (
  missingPermissionFlags: PermissionFlagType[],
): string => {
  const quotedLabels = missingPermissionFlags.map(
    (permissionFlag) => `"${findPermissionFlagLabel(permissionFlag)}"`,
  );

  return quotedLabels.length === 1
    ? `the ${quotedLabels[0]} permission`
    : `the ${quotedLabels.join(' and ')} permissions`;
};
