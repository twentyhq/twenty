import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { produce } from 'immer';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const getRoleWithUpsertedRecordLevelPermissionFieldPermission = ({
  role,
  fieldPermissionToUpsert,
}: {
  role: RoleWithPartialMembers;
  fieldPermissionToUpsert: FieldPermission;
}) =>
  produce(role, (draftRole) => {
    const fieldPermissions = draftRole.rowLevelPermissionFieldPermissions ?? [];

    const indexOfExistingFieldPermission = fieldPermissions.findIndex(
      ({ fieldMetadataId, rowLevelPermissionPredicateGroupId }) =>
        fieldMetadataId === fieldPermissionToUpsert.fieldMetadataId &&
        rowLevelPermissionPredicateGroupId ===
          fieldPermissionToUpsert.rowLevelPermissionPredicateGroupId,
    );

    if (indexOfExistingFieldPermission > -1) {
      fieldPermissions[indexOfExistingFieldPermission] =
        fieldPermissionToUpsert;
    } else {
      fieldPermissions.push(fieldPermissionToUpsert);
    }

    draftRole.rowLevelPermissionFieldPermissions = fieldPermissions;
  });
