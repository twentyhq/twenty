import {
  type FieldRestrictionsManifest,
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
  type RowLevelPermissionRulePredicateGroupManifest,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { getRulePredicates } from '@/settings/roles/role-permissions/object-overrides/utils/getRulePredicates';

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

const withoutNullProperties = <TManifest extends object>(
  manifest: TManifest,
): TManifest =>
  Object.fromEntries(
    Object.entries(manifest).filter(([, value]) => isDefined(value)),
  ) as TManifest;

type Conditions = Pick<
  RowLevelPermissionRulePredicateGroupManifest,
  'predicates' | 'predicateGroups'
>;

// The conditions editor writes null where a stored condition has no property
const getConditionsToSave = ({
  predicates,
  predicateGroups,
}: Conditions): Conditions => ({
  ...(isNonEmptyArray(predicates) && {
    predicates: predicates.map(withoutNullProperties),
  }),
  ...(isNonEmptyArray(predicateGroups) && {
    predicateGroups: predicateGroups.map(
      ({ predicates, predicateGroups, ...predicateGroup }) => ({
        ...withoutNullProperties(predicateGroup),
        ...getConditionsToSave({ predicates, predicateGroups }),
      }),
    ),
  }),
});

const getObjectToSave = ({
  unreadableFields,
  uneditableFields,
  rowLevelRecordsPermissions = [],
  ...objectGrant
}: ObjectRecordsPermissionsManifest): ObjectRecordsPermissionsManifest => {
  const rules = rowLevelRecordsPermissions
    .filter((rule) => getRulePredicates(rule).length > 0)
    .map(
      ({
        unreadableFields,
        uneditableFields,
        predicates,
        predicateGroups,
        ...rule
      }) => ({
        ...rule,
        ...getConditionsToSave({ predicates, predicateGroups }),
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
