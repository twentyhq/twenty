import {
  type DeclaredRoleGrants,
  diffGrants,
  type RolePermissionGrants,
} from 'twenty-shared/application';

import { unionGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/union-grant-role-permissions.util';

const COMPANY = 'company-universal-identifier';
const CUSTOM_PET = 'custom-pet-universal-identifier';
const LINEAR = 'linear-universal-identifier';

const findObject = (
  grants: RolePermissionGrants,
  objectUniversalIdentifier: string,
) =>
  grants.recordsPermissions?.objects?.find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  );

describe('unionGrantRolePermissions', () => {
  it('leaves nothing pending and keeps the objects the admin added', () => {
    const requestedPermissions: DeclaredRoleGrants = {
      recordsPermissions: {
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      },
      permissionFlagUniversalIdentifiers: ['flag'],
    };

    const union = unionGrantRolePermissions({
      requestedPermissions,
      grantPermissions: {
        recordsPermissions: {
          objects: [
            { objectUniversalIdentifier: CUSTOM_PET, canReadAllRecords: true },
          ],
        },
      },
    });

    expect(
      diffGrants({ requested: requestedPermissions, granted: union }),
    ).toEqual([]);
    expect(findObject(union, CUSTOM_PET)).toEqual({
      objectUniversalIdentifier: CUSTOM_PET,
      canReadAllRecords: true,
    });
  });

  it('combines the actions both sides give on the same object', () => {
    const union = unionGrantRolePermissions({
      requestedPermissions: {
        recordsPermissions: {
          objects: [
            {
              objectUniversalIdentifier: COMPANY,
              canReadAllRecords: true,
              canSoftDeleteAllRecords: true,
            },
          ],
        },
      },
      grantPermissions: {
        recordsPermissions: {
          objects: [
            {
              objectUniversalIdentifier: COMPANY,
              canReadAllRecords: true,
              canUpdateAllRecords: true,
            },
          ],
        },
      },
    });

    expect(findObject(union, COMPANY)).toMatchObject({
      canReadAllRecords: true,
      canUpdateAllRecords: true,
      canSoftDeleteAllRecords: true,
    });
    expect(findObject(union, COMPANY)?.canDestroyAllRecords).toBeFalsy();
  });

  it('keeps the role-wide access the admin added on an object the request leaves off', () => {
    const union = unionGrantRolePermissions({
      requestedPermissions: {
        recordsPermissions: {
          objects: [
            { objectUniversalIdentifier: COMPANY, canReadAllRecords: false },
          ],
        },
      },
      grantPermissions: { recordsPermissions: { canReadAllRecords: true } },
    });

    expect(union.recordsPermissions?.canReadAllRecords).toBe(true);
    expect(findObject(union, COMPANY)?.canReadAllRecords).not.toBe(false);
  });

  it('applies a role-wide request without narrowing it to what was granted per object', () => {
    const union = unionGrantRolePermissions({
      requestedPermissions: { recordsPermissions: { canReadAllRecords: true } },
      grantPermissions: {
        recordsPermissions: {
          objects: [
            {
              objectUniversalIdentifier: CUSTOM_PET,
              canReadAllRecords: true,
              canUpdateAllRecords: true,
            },
          ],
        },
      },
    });

    expect(union.recordsPermissions).toMatchObject({
      canReadAllRecords: true,
      canUpdateAllRecords: false,
    });
    expect(findObject(union, CUSTOM_PET)).toMatchObject({
      canUpdateAllRecords: true,
    });
  });

  it('applies the requested switches, application access and permission flags', () => {
    expect(
      unionGrantRolePermissions({
        requestedPermissions: {
          canAccessAllTools: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier: LINEAR,
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
          ],
          permissionFlagUniversalIdentifiers: ['flag'],
        },
        grantPermissions: {},
      }),
    ).toMatchObject({
      canUpdateAllSettings: false,
      canAccessAllTools: true,
      applicationPermissions: [
        {
          applicationUniversalIdentifier: LINEAR,
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        },
      ],
      permissionFlagUniversalIdentifiers: ['flag'],
    });
  });

  it('matches the request when the admin added nothing', () => {
    const requestedPermissions: DeclaredRoleGrants = {
      recordsPermissions: {
        objects: [
          { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
        ],
      },
    };

    expect(
      unionGrantRolePermissions({ requestedPermissions, grantPermissions: {} })
        .recordsPermissions?.objects,
    ).toEqual(requestedPermissions.recordsPermissions?.objects);
  });
});
