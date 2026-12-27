import { type RoleManifest } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

export const hasObjectFieldRestriction = (objectReference: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier: string;
}): boolean => {
  const object = getObjectRecordsPermissions(objectReference);

  return (
    isNonEmptyArray(object?.unreadableFields) ||
    isNonEmptyArray(object?.uneditableFields)
  );
};
