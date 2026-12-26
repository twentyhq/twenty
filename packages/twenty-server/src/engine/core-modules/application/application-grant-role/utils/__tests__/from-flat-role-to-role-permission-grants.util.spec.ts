import { fromFlatRoleToRolePermissionGrants } from 'src/engine/core-modules/application/application-grant-role/utils/from-flat-role-to-role-permission-grants.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

const EMPTY_MAPS = {
  byUniversalIdentifier: {},
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
};

const findPersonGrant = (
  objectPermission: Record<string, boolean | null>,
  canCreateAllObjectRecords: boolean,
) =>
  fromFlatRoleToRolePermissionGrants({
    flatRole: {
      canCreateAllObjectRecords,
      objectPermissionUniversalIdentifiers: ['person-permission'],
      rowLevelPermissionRuleUniversalIdentifiers: [],
      roleApplicationUniversalIdentifiers: [],
      rolePermissionFlagUniversalIdentifiers: [],
    } as unknown as FlatRole,
    flatObjectPermissionMaps: {
      ...EMPTY_MAPS,
      byUniversalIdentifier: {
        'person-permission': {
          objectMetadataUniversalIdentifier: 'person',
          ...objectPermission,
        } as never,
      },
    },
    flatRolePermissionFlagMaps: EMPTY_MAPS,
    flatRoleApplicationMaps: EMPTY_MAPS,
  }).recordsPermissions?.objects?.[0];

describe('fromFlatRoleToRolePermissionGrants', () => {
  it('falls back to the role for an unset create, as the runtime does, and not to update', () => {
    expect(
      findPersonGrant(
        { canCreateObjectRecords: null, canUpdateObjectRecords: true },
        false,
      ),
    ).toMatchObject({ canCreateAllRecords: false, canUpdateAllRecords: true });
  });

  it('leaves both unset when the object sets neither', () => {
    expect(
      findPersonGrant(
        { canCreateObjectRecords: null, canUpdateObjectRecords: null },
        true,
      ),
    ).toMatchObject({
      canCreateAllRecords: undefined,
      canUpdateAllRecords: undefined,
    });
  });
});
