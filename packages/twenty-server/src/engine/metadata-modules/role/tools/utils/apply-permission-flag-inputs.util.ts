import { isDefined } from 'twenty-shared/utils';

import { type SaveRolePermissionFlagInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleInputNameResolver } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-name-resolver.util';
import { type RoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';

export const applyPermissionFlagInputs = ({
  permissionFlagInputs,
  storedPermissionFlagIdentifiers,
  nameResolver,
  problems,
}: {
  permissionFlagInputs: SaveRolePermissionFlagInput[];
  storedPermissionFlagIdentifiers: string[];
  nameResolver: Pick<RoleInputNameResolver, 'findPermissionFlag'>;
  problems: Pick<RoleInputProblems, 'reportRepeated'>;
}): string[] => {
  const permissionFlagIdentifiers = new Set(storedPermissionFlagIdentifiers);

  permissionFlagInputs.forEach(({ key, isGranted }, index) => {
    const permissionFlag = nameResolver.findPermissionFlag({
      path: `permissionFlags[${index}].key`,
      key,
    });

    if (!isDefined(permissionFlag)) {
      return;
    }

    if (isGranted) {
      permissionFlagIdentifiers.add(permissionFlag.universalIdentifier);
    } else {
      permissionFlagIdentifiers.delete(permissionFlag.universalIdentifier);
    }
  });
  problems.reportRepeated({
    path: 'permissionFlags',
    names: permissionFlagInputs.map(({ key }) => key),
  });

  return [...permissionFlagIdentifiers];
};
