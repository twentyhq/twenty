import {
  type RoleManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';

import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';

export const getRoleWithUpdatedRule = ({
  role,
  objectUniversalIdentifier,
  ruleUniversalIdentifier,
  getUpdatedRule,
}: {
  role: RoleManifest;
  objectUniversalIdentifier: string;
  ruleUniversalIdentifier: string;
  getUpdatedRule: (
    rule: RowLevelRecordsPermissionsManifest,
  ) => RowLevelRecordsPermissionsManifest;
}): RoleManifest =>
  getRoleWithUpdatedObject({
    role,
    objectUniversalIdentifier,
    getUpdatedObject: (object) => ({
      ...object,
      rowLevelRecordsPermissions: object.rowLevelRecordsPermissions?.map(
        (rule) =>
          rule.universalIdentifier === ruleUniversalIdentifier
            ? getUpdatedRule(rule)
            : rule,
      ),
    }),
  });
