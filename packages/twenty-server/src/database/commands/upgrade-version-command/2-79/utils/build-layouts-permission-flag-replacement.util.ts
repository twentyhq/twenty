import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { LAYOUTS_PERMISSION_FLAG_REPLACEMENTS } from 'src/database/commands/upgrade-version-command/2-79/constants/layouts-permission-flag-replacements.constant';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { fromCreateRolePermissionFlagInputToFlatRolePermissionFlagToCreate } from 'src/engine/metadata-modules/flat-role-permission-flag/utils/from-create-role-permission-flag-input-to-flat-role-permission-flag-to-create.util';
import { isRolePermissionFlagOnOneItem } from 'src/engine/metadata-modules/role-permission-flag/utils/is-role-permission-flag-on-one-item.util';

type LayoutsPermissionFlagReplacement = {
  flatEntityToCreate: ReturnType<
    typeof fromCreateRolePermissionFlagInputToFlatRolePermissionFlagToCreate
  >[];
  flatEntityToDelete: FlatRolePermissionFlag[];
};

const NOTHING_TO_REPLACE: LayoutsPermissionFlagReplacement = {
  flatEntityToCreate: [],
  flatEntityToDelete: [],
};

export const buildLayoutsPermissionFlagReplacement = ({
  flatPermissionFlagMaps,
  flatRoleMaps,
  flatRolePermissionFlagMaps,
  workspaceCustomFlatApplication,
}: {
  workspaceCustomFlatApplication: FlatApplication;
} & Pick<
  AllFlatEntityMaps,
  'flatPermissionFlagMaps' | 'flatRoleMaps' | 'flatRolePermissionFlagMaps'
>): LayoutsPermissionFlagReplacement => {
  const replacementPermissionFlags = LAYOUTS_PERMISSION_FLAG_REPLACEMENTS.map(
    (itemPermissionFlag) =>
      flatPermissionFlagMaps.byUniversalIdentifier[
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[itemPermissionFlag]
      ],
  ).filter(isDefined);

  // LAYOUTS keeps granting its actions, so a role is better left alone than given only some of them
  if (
    replacementPermissionFlags.length <
    LAYOUTS_PERMISSION_FLAG_REPLACEMENTS.length
  ) {
    return NOTHING_TO_REPLACE;
  }

  const rolePermissionFlags = Object.values(
    flatRolePermissionFlagMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (rolePermissionFlag) =>
        !isRolePermissionFlagOnOneItem(rolePermissionFlag),
    );

  // The roles of installed apps mirror what their manifest requests, which can still be LAYOUTS
  const flatEntityToDelete = rolePermissionFlags.filter(
    (rolePermissionFlag) =>
      rolePermissionFlag.permissionFlagUniversalIdentifier ===
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.LAYOUTS &&
      rolePermissionFlag.applicationUniversalIdentifier ===
        workspaceCustomFlatApplication.universalIdentifier &&
      flatRoleMaps.byUniversalIdentifier[
        rolePermissionFlag.roleUniversalIdentifier
      ]?.isEditable === true,
  );

  const flatEntityToCreate = flatEntityToDelete.flatMap(
    ({ roleId, roleUniversalIdentifier }) =>
      replacementPermissionFlags
        .filter(
          ({ universalIdentifier }) =>
            !rolePermissionFlags.some(
              (rolePermissionFlag) =>
                rolePermissionFlag.roleUniversalIdentifier ===
                  roleUniversalIdentifier &&
                rolePermissionFlag.permissionFlagUniversalIdentifier ===
                  universalIdentifier,
            ),
        )
        .map(({ id }) =>
          fromCreateRolePermissionFlagInputToFlatRolePermissionFlagToCreate({
            createRolePermissionFlagInput: { roleId, permissionFlagId: id },
            flatApplication: workspaceCustomFlatApplication,
            flatPermissionFlagMaps,
            flatRoleMaps,
          }),
        ),
  );

  return { flatEntityToCreate, flatEntityToDelete };
};
