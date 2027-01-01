import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

describe('Permission flag upsert should succeed', () => {
  let createdRoleId: string;

  beforeAll(async () => {
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Test Role For Permission Flag Success',
        description: 'Role for permission flag successful tests',
        icon: 'IconSettings',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: true,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: false,
      },
    });

    const roleId = roleData?.createOneRole?.id;
    jestExpectToBeDefined(roleId);
    createdRoleId = roleId;
  });

  afterAll(async () => {
    if (createdRoleId) {
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: createdRoleId },
      });
    }
  });

  it('should upsert with no permission flags', async () => {
    const { data } = await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        permissionFlagUniversalIdentifiers: [],
      },
    });

    expect(data?.upsertPermissionFlags).toEqual([]);
  });

  it('should upsert with one permission flag', async () => {
    const { data } = await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.DATA_MODEL],
      },
    });

    expect(data?.upsertPermissionFlags).toHaveLength(1);
    expect(data?.upsertPermissionFlags?.[0]).toMatchObject({
      roleId: createdRoleId,
      permissionFlagUniversalIdentifier: SystemPermissionFlag.DATA_MODEL,
    });
    expect(data?.upsertPermissionFlags?.[0].id).toBeDefined();
  });

  it('should upsert with multiple permission flags', async () => {
    const { data } = await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        permissionFlagUniversalIdentifiers: [
          SystemPermissionFlag.DATA_MODEL,
          SystemPermissionFlag.ROLES,
          SystemPermissionFlag.VIEWS,
        ],
      },
    });

    expect(
      data?.upsertPermissionFlags
        ?.map(
          ({ permissionFlagUniversalIdentifier }) =>
            permissionFlagUniversalIdentifier,
        )
        .sort(),
    ).toEqual(
      [
        SystemPermissionFlag.DATA_MODEL,
        SystemPermissionFlag.ROLES,
        SystemPermissionFlag.VIEWS,
      ].sort(),
    );
  });

  it('should upsert to remove some flags (replace with subset)', async () => {
    const { data } = await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.DATA_MODEL],
      },
    });

    expect(data?.upsertPermissionFlags).toHaveLength(1);
    expect(
      data?.upsertPermissionFlags?.[0].permissionFlagUniversalIdentifier,
    ).toBe(SystemPermissionFlag.DATA_MODEL);
  });

  it('should still accept the deprecated permission flag keys', async () => {
    const { data } = await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        permissionFlagKeys: [PermissionFlagType.ROLES],
      },
    });

    expect(data?.upsertPermissionFlags).toHaveLength(1);
    expect(data?.upsertPermissionFlags?.[0]).toMatchObject({
      permissionFlagUniversalIdentifier: SystemPermissionFlag.ROLES,
      flag: PermissionFlagType.ROLES,
    });
  });

  it('should upsert back to empty', async () => {
    const { data } = await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: createdRoleId,
        permissionFlagUniversalIdentifiers: [],
      },
    });

    expect(data?.upsertPermissionFlags).toEqual([]);
  });
});
