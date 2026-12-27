import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { computeRolesBypassingChannelVisibility } from 'src/engine/permissions/internal/channel-visibility/utils/compute-roles-bypassing-channel-visibility.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const OBJECT_METADATA_ID = 'object-metadata-id';

const buildRole = ({
  id,
  universalIdentifier = `${id}-universal-identifier`,
  canBeAssignedToUsers = true,
}: {
  id: string;
  universalIdentifier?: string;
  canBeAssignedToUsers?: boolean;
}) => ({ id, universalIdentifier, canBeAssignedToUsers });

const buildRolesPermissions = (
  canReadAllRecordsByRoleId: Record<string, boolean>,
): Record<string, RoleRecordsPermissions> =>
  Object.fromEntries(
    Object.entries(canReadAllRecordsByRoleId).map(
      ([roleId, canReadAllRecords]) => [
        roleId,
        {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          canSoftDeleteAllRecords: true,
          canDestroyAllRecords: true,
          objects: {
            [OBJECT_METADATA_ID]: {
              canReadAllRecords,
              canCreateAllRecords: false,
              canUpdateAllRecords: false,
              canSoftDeleteAllRecords: false,
              canDestroyAllRecords: false,
              unreadableFields: [],
              uneditableFields: [],
            },
          },
        },
      ],
    ),
  );

const ADMIN_ROLE = buildRole({
  id: 'admin',
  universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
});

describe('computeRolesBypassingChannelVisibility', () => {
  it('should report no role when no role reads all the records of the object', () => {
    expect(
      computeRolesBypassingChannelVisibility({
        flatRoles: [ADMIN_ROLE, buildRole({ id: 'member' })],
        rolesPermissions: buildRolesPermissions({
          admin: false,
          member: false,
        }),
        objectMetadataId: OBJECT_METADATA_ID,
      }),
    ).toEqual({ isAdminRoleIncluded: false, otherRoleCount: 0 });
  });

  it('should report the admin role apart from the other roles', () => {
    expect(
      computeRolesBypassingChannelVisibility({
        flatRoles: [
          ADMIN_ROLE,
          buildRole({ id: 'member' }),
          buildRole({ id: 'support' }),
          buildRole({ id: 'sales' }),
        ],
        rolesPermissions: buildRolesPermissions({
          admin: true,
          member: false,
          support: true,
          sales: true,
        }),
        objectMetadataId: OBJECT_METADATA_ID,
      }),
    ).toEqual({ isAdminRoleIncluded: true, otherRoleCount: 2 });
  });

  it('should count roles when the admin role does not read all records', () => {
    expect(
      computeRolesBypassingChannelVisibility({
        flatRoles: [
          ADMIN_ROLE,
          buildRole({ id: 'support' }),
          buildRole({ id: 'sales' }),
        ],
        rolesPermissions: buildRolesPermissions({
          admin: false,
          support: true,
          sales: true,
        }),
        objectMetadataId: OBJECT_METADATA_ID,
      }),
    ).toEqual({ isAdminRoleIncluded: false, otherRoleCount: 2 });
  });

  it('should leave out roles that cannot be assigned to users', () => {
    expect(
      computeRolesBypassingChannelVisibility({
        flatRoles: [buildRole({ id: 'apiKey', canBeAssignedToUsers: false })],
        rolesPermissions: buildRolesPermissions({ apiKey: true }),
        objectMetadataId: OBJECT_METADATA_ID,
      }),
    ).toEqual({ isAdminRoleIncluded: false, otherRoleCount: 0 });
  });
});
