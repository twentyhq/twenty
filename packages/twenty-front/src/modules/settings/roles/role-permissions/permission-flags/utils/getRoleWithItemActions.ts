import { PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS } from '@/settings/roles/role-permissions/permission-flags/constants/PermissionFlagTypesMadeOfActions';
import { getItemPermissionFlagsCoveredBy } from '@/settings/roles/role-permissions/permission-flags/utils/getItemPermissionFlagsCoveredBy';
import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';
import {
  getGrantingPermissionFlagTypes,
  type ItemPermissionFlagType,
  type RoleManifest,
} from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';

const toUniversalIdentifier = (itemPermissionFlag: ItemPermissionFlagType) =>
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[itemPermissionFlag];

export const getRoleWithItemActions = <
  TGrants extends Pick<RoleManifest, 'permissionFlagUniversalIdentifiers'>,
>({
  role,
  changeableItemPermissionFlags,
  grantedItemPermissionFlags,
}: {
  role: TGrants;
  changeableItemPermissionFlags: ItemPermissionFlagType[];
  grantedItemPermissionFlags: ItemPermissionFlagType[];
}): TGrants => {
  const splitPermissionFlagTypes = PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS.filter(
    (permissionFlagType) =>
      role.permissionFlagUniversalIdentifiers?.includes(
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlagType],
      ) === true &&
      changeableItemPermissionFlags.some((itemPermissionFlag) =>
        getGrantingPermissionFlagTypes(itemPermissionFlag).includes(
          permissionFlagType,
        ),
      ),
  );

  // Actions of the other item types under the same broad flag stay granted
  const keptItemPermissionFlags = splitPermissionFlagTypes
    .flatMap(getItemPermissionFlagsCoveredBy)
    .filter(
      (itemPermissionFlag) =>
        !changeableItemPermissionFlags.includes(itemPermissionFlag),
    );

  return getRoleWithPermissionFlags({
    role,
    changeableUniversalIdentifiers: [
      ...splitPermissionFlagTypes.map(
        (permissionFlagType) =>
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlagType],
      ),
      ...keptItemPermissionFlags.map(toUniversalIdentifier),
      ...changeableItemPermissionFlags.map(toUniversalIdentifier),
    ],
    grantedUniversalIdentifiers: [
      ...keptItemPermissionFlags,
      ...grantedItemPermissionFlags,
    ].map(toUniversalIdentifier),
  });
};
