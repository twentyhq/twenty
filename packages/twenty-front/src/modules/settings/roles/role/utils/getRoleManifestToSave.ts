import {
  type FieldRestrictionsManifest,
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { getRulePredicates } from '@/settings/roles/role-permissions/object-overrides/utils/getRulePredicates';

// Stored rows are matched by field and object, so their identifiers are not sent back
const getFieldRestrictionsToSave = ({
  unreadableFields,
  uneditableFields,
}: FieldRestrictionsManifest): FieldRestrictionsManifest => ({
  ...(isNonEmptyArray(unreadableFields) && {
    unreadableFields: unreadableFields.toSorted(),
  }),
  ...(isNonEmptyArray(uneditableFields) && {
    uneditableFields: uneditableFields.toSorted(),
  }),
});

const getObjectToSave = ({
  universalIdentifier: _universalIdentifier,
  unreadableFields,
  uneditableFields,
  fieldPermissionIdentifiers: _fieldPermissionIdentifiers,
  rowLevelRecordsPermissions = [],
  ...objectGrant
}: ObjectRecordsPermissionsManifest): ObjectRecordsPermissionsManifest => {
  const rules = rowLevelRecordsPermissions
    .filter((rule) => getRulePredicates(rule).length > 0)
    .map(
      ({
        unreadableFields,
        uneditableFields,
        fieldPermissionIdentifiers: _fieldPermissionIdentifiers,
        ...rule
      }) => ({
        ...rule,
        ...getFieldRestrictionsToSave({ unreadableFields, uneditableFields }),
      }),
    );

  return {
    ...objectGrant,
    ...getFieldRestrictionsToSave({ unreadableFields, uneditableFields }),
    ...(isNonEmptyArray(rules) && { rowLevelRecordsPermissions: rules }),
  };
};

// Drops what an unfinished or undone edit leaves in the draft, so two equal roles compare equal
export const getRoleManifestToSave = (role: RoleManifest): RoleManifest => ({
  ...role,
  permissionFlagUniversalIdentifiers: (
    role.permissionFlagUniversalIdentifiers ?? []
  ).toSorted(),
  applicationPermissions: (role.applicationPermissions ?? []).toSorted(
    (applicationA, applicationB) =>
      applicationA.applicationUniversalIdentifier.localeCompare(
        applicationB.applicationUniversalIdentifier,
      ),
  ),
  recordsPermissions: {
    ...role.recordsPermissions,
    objects: role.recordsPermissions.objects
      .map(getObjectToSave)
      .filter((object) => Object.keys(object).length > 1)
      .toSorted((objectA, objectB) =>
        objectA.objectUniversalIdentifier.localeCompare(
          objectB.objectUniversalIdentifier,
        ),
      ),
  },
});
