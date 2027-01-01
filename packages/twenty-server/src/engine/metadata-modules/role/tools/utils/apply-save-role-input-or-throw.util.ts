import { msg } from '@lingui/core/macro';
import { type RoleManifest } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type SaveRoleInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';
import { applyApplicationInputs } from 'src/engine/metadata-modules/role/tools/utils/apply-application-inputs.util';
import { applyObjectInputs } from 'src/engine/metadata-modules/role/tools/utils/apply-object-inputs.util';
import { applyPermissionFlagInputs } from 'src/engine/metadata-modules/role/tools/utils/apply-permission-flag-inputs.util';
import { applyRecordsPermissionsInput } from 'src/engine/metadata-modules/role/tools/utils/apply-records-permissions-input.util';
import { createRoleInputNameResolver } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-name-resolver.util';
import { createRoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

export const applySaveRoleInputOrThrow = ({
  input: {
    id: _id,
    label,
    description,
    icon,
    canReadAllRecords,
    canCreateAllRecords,
    canUpdateAllRecords,
    canSoftDeleteAllRecords,
    canDestroyAllRecords,
    canAccessAllApplications: sentCanAccessAllApplications,
    objects = [],
    permissionFlags = [],
    applications = [],
    ...roleWideAccess
  },
  roleManifest,
  flatEntityMaps,
}: {
  input: SaveRoleInput;
  roleManifest: RoleManifest;
  flatEntityMaps: RoleToolFlatEntityMaps;
}): RoleManifest => {
  const problems = createRoleInputProblems();
  const nameResolver = createRoleInputNameResolver({
    flatEntityMaps,
    problems,
  });
  const canAccessAllApplications =
    sentCanAccessAllApplications ??
    roleManifest.canAccessAllApplications ??
    false;

  const changedRoleManifest: RoleManifest = {
    ...roleManifest,
    ...roleWideAccess,
    canAccessAllApplications,
    label: label ?? roleManifest.label,
    description:
      description === undefined
        ? roleManifest.description
        : (description ?? undefined),
    icon: icon === undefined ? roleManifest.icon : (icon ?? undefined),
    recordsPermissions: {
      ...applyRecordsPermissionsInput({
        stored: roleManifest.recordsPermissions,
        input: {
          canReadAllRecords,
          canCreateAllRecords,
          canUpdateAllRecords,
          canSoftDeleteAllRecords,
          canDestroyAllRecords,
        },
      }),
      objects: applyObjectInputs({
        objectInputs: objects,
        storedObjects: roleManifest.recordsPermissions.objects,
        flatEntityMaps,
        nameResolver,
        problems,
      }),
    },
    permissionFlagUniversalIdentifiers: applyPermissionFlagInputs({
      permissionFlagInputs: permissionFlags,
      storedPermissionFlagIdentifiers:
        roleManifest.permissionFlagUniversalIdentifiers ?? [],
      nameResolver,
      problems,
    }),
    applicationPermissions: applyApplicationInputs({
      applicationInputs: applications,
      storedApplications: roleManifest.applicationPermissions ?? [],
      canAccessAllApplications,
      nameResolver,
      problems,
    }),
  };

  if (isNonEmptyArray(problems.problems)) {
    throw new PermissionsException(
      `Nothing was changed. Fix ${problems.problems.length === 1 ? 'this' : `these ${problems.problems.length} problems`} and call save_role again:\n${problems.problems.map((problem) => `- ${problem}`).join('\n')}`,
      PermissionsExceptionCode.INVALID_ARG,
      {
        userFriendlyMessage: msg`The role was not saved because some of the requested changes are not valid.`,
      },
    );
  }

  return changedRoleManifest;
};
