import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { sortByProperty } from '~/utils/array/sortByProperty';
import { getDirtyFields } from '~/utils/getDirtyFields';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const sortById = <TItem extends { id: string }>(
  items: TItem[] | null | undefined,
) => (items ?? []).toSorted(sortByProperty('id'));

const getComparablePermissionFlagUniversalIdentifiers = (
  permissionFlags: RoleWithPartialMembers['permissionFlags'],
) =>
  permissionFlags
    ?.map(
      ({ permissionFlagUniversalIdentifier }) =>
        permissionFlagUniversalIdentifier,
    )
    .sort() ?? [];

const getComparableRoleApplications = (
  roleApplications: RoleWithPartialMembers['roleApplications'],
) =>
  roleApplications
    .map(
      ({
        authorizedApplicationId,
        canAccessApplication,
        canAccessAllPermissionFlags,
      }) => ({
        authorizedApplicationId,
        canAccessApplication,
        canAccessAllPermissionFlags,
      }),
    )
    .toSorted(sortByProperty('authorizedApplicationId'));

export const getRoleDirtyFields = (
  draftRole: RoleWithPartialMembers,
  persistedRole: RoleWithPartialMembers | undefined,
): Partial<RoleWithPartialMembers> => {
  const dirtyFields = getDirtyFields(draftRole, persistedRole);

  if (!isDefined(persistedRole)) {
    return dirtyFields;
  }

  const isSameByKey: Record<string, boolean> = {
    permissionFlags: isDeeplyEqual(
      getComparablePermissionFlagUniversalIdentifiers(
        draftRole.permissionFlags,
      ),
      getComparablePermissionFlagUniversalIdentifiers(
        persistedRole.permissionFlags,
      ),
    ),
    roleApplications: isDeeplyEqual(
      getComparableRoleApplications(draftRole.roleApplications),
      getComparableRoleApplications(persistedRole.roleApplications),
    ),
    rowLevelPermissionPredicates: isDeeplyEqual(
      sortById(draftRole.rowLevelPermissionPredicates),
      sortById(persistedRole.rowLevelPermissionPredicates),
    ),
    rowLevelPermissionPredicateGroups: isDeeplyEqual(
      sortById(draftRole.rowLevelPermissionPredicateGroups),
      sortById(persistedRole.rowLevelPermissionPredicateGroups),
    ),
    rowLevelPermissionRules: isDeeplyEqual(
      sortById(draftRole.rowLevelPermissionRules),
      sortById(persistedRole.rowLevelPermissionRules),
    ),
  };

  return Object.fromEntries(
    Object.entries(dirtyFields).filter(([key]) => !isSameByKey[key]),
  );
};
