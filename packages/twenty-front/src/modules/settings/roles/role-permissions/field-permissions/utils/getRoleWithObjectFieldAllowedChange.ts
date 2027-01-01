import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getNextFieldRestriction } from '@/settings/roles/role-permissions/field-permissions/utils/getNextFieldRestriction';
import { getWithFieldRestriction } from '@/settings/roles/role-permissions/field-permissions/utils/getWithFieldRestriction';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';

type ObjectField = {
  objectUniversalIdentifier: string;
  fieldUniversalIdentifier: string;
};

// The inverse field exposes the same link, so restricting one side of a relation restricts both
export const getRoleWithObjectFieldAllowedChange = ({
  role,
  objectField,
  inverseObjectField,
  mode,
  isAllowed,
}: {
  role: RoleManifest;
  objectField: ObjectField;
  inverseObjectField: ObjectField | undefined;
  mode: SettingsRoleFieldsSelectMode;
  isAllowed: boolean;
}): RoleManifest => {
  const fieldRestriction = getNextFieldRestriction({
    fieldRestrictions: getObjectRecordsPermissions({
      role,
      objectUniversalIdentifier: objectField.objectUniversalIdentifier,
    }),
    fieldUniversalIdentifier: objectField.fieldUniversalIdentifier,
    mode,
    isAllowed,
  });

  return [objectField, inverseObjectField]
    .filter(isDefined)
    .reduce<RoleManifest>(
      (currentRole, { objectUniversalIdentifier, fieldUniversalIdentifier }) =>
        getRoleWithUpdatedObject({
          role: currentRole,
          objectUniversalIdentifier,
          getUpdatedObject: (object) =>
            getWithFieldRestriction({
              fieldRestrictions: object,
              fieldUniversalIdentifier,
              ...fieldRestriction,
            }),
        }),
      role,
    );
};
