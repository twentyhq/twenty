import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getObjectRowLevelPermissionRules } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRowLevelPermissionRules';

export const getCoreAgentObjectRules = ({
  role,
  objectUniversalIdentifier,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'> | undefined;
  objectUniversalIdentifier: string;
}) => {
  if (!isDefined(role)) {
    return { hasRule: false, unreadableFieldCount: 0, readOnlyFieldCount: 0 };
  }

  const { unreadableFields = [], uneditableFields = [] } =
    getObjectRecordsPermissions({ role, objectUniversalIdentifier }) ?? {};

  return {
    hasRule:
      getObjectRowLevelPermissionRules({ role, objectUniversalIdentifier })
        .length > 0,
    unreadableFieldCount: unreadableFields.length,
    readOnlyFieldCount: uneditableFields.filter(
      (field) => !unreadableFields.includes(field),
    ).length,
  };
};
