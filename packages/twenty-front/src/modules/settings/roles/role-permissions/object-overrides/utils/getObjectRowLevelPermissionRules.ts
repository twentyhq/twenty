import {
  type RoleManifest,
  type RowLevelPermissionRulePredicateManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getRulePredicates } from '@/settings/roles/role-permissions/object-overrides/utils/getRulePredicates';

type ObjectRowLevelPermissionRule = {
  rule: RowLevelRecordsPermissionsManifest;
  predicates: RowLevelPermissionRulePredicateManifest[];
};

export const getObjectRowLevelPermissionRules = ({
  role,
  objectUniversalIdentifier,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier: string;
}): ObjectRowLevelPermissionRule[] =>
  (
    getObjectRecordsPermissions({ role, objectUniversalIdentifier })
      ?.rowLevelRecordsPermissions ?? []
  )
    .map((rule) => ({ rule, predicates: getRulePredicates(rule) }))
    .filter(({ predicates }) => predicates.length > 0)
    .map(({ rule, predicates }) => ({
      rule,
      predicates: predicates.filter(
        ({ relationFieldUniversalIdentifier }) =>
          !isDefined(relationFieldUniversalIdentifier),
      ),
    }));
