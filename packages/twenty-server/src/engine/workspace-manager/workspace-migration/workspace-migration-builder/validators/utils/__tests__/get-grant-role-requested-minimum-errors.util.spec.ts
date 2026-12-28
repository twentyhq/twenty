import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { getGrantRoleRequestedMinimumErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-grant-role-requested-minimum-errors.util';

const REQUESTED_ROLE_ID = 'requested-role-id';
const PETS = 'pets-universal-identifier';

const NO_RECORDS = {
  canReadAllObjectRecords: false,
  canCreateAllObjectRecords: false,
  canUpdateAllObjectRecords: false,
  canSoftDeleteAllObjectRecords: false,
  canDestroyAllObjectRecords: false,
};

const READ_ALL = { ...NO_RECORDS, canReadAllObjectRecords: true };

const PETS_READ = {
  canReadObjectRecords: true,
  canCreateObjectRecords: null,
  canUpdateObjectRecords: null,
  canSoftDeleteObjectRecords: null,
  canDestroyObjectRecords: null,
};

const PETS_CLEARED = { ...PETS_READ, canReadObjectRecords: null };

// The request asks to see Pets through an object row, with every role-wide switch off
const flatRoleMaps = {
  byUniversalIdentifier: {
    'requested-role': {
      id: REQUESTED_ROLE_ID,
      universalIdentifier: 'requested-role',
      objectPermissionUniversalIdentifiers: ['requested-pets'],
      ...NO_RECORDS,
    },
  },
} as unknown as UniversalFlatEntityMaps<UniversalFlatRole>;

const flatObjectPermissionMaps = {
  byUniversalIdentifier: {
    'requested-pets': {
      universalIdentifier: 'requested-pets',
      objectMetadataUniversalIdentifier: PETS,
      ...PETS_READ,
    },
  },
} as unknown as UniversalFlatEntityMaps<UniversalFlatObjectPermission>;

const getErrorCodes = (
  args: Partial<Parameters<typeof getGrantRoleRequestedMinimumErrors>[0]>,
) =>
  getGrantRoleRequestedMinimumErrors({
    grantApplication: { requestedRoleId: REQUESTED_ROLE_ID },
    flatRoleMaps,
    flatObjectPermissionMaps,
    fromRoleRecordsSwitches: NO_RECORDS,
    toRoleRecordsSwitches: NO_RECORDS,
    ...args,
  }).map(({ code }) => code);

describe('getGrantRoleRequestedMinimumErrors', () => {
  it('refuses turning off a requested object action', () => {
    expect(
      getErrorCodes({
        objectUniversalIdentifier: PETS,
        fromObjectRecordsPermissions: PETS_READ,
        toObjectRecordsPermissions: {
          ...PETS_READ,
          canReadObjectRecords: false,
        },
      }),
    ).toEqual([
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    ]);
  });

  it('refuses clearing a requested object action even when the role-wide switch still covers it', () => {
    expect(
      getErrorCodes({
        fromRoleRecordsSwitches: READ_ALL,
        toRoleRecordsSwitches: READ_ALL,
        objectUniversalIdentifier: PETS,
        fromObjectRecordsPermissions: PETS_READ,
        toObjectRecordsPermissions: PETS_CLEARED,
      }),
    ).toEqual([
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    ]);
  });

  it('refuses deleting the row of a requested object even when the role-wide switch still covers it', () => {
    expect(
      getErrorCodes({
        fromRoleRecordsSwitches: READ_ALL,
        toRoleRecordsSwitches: READ_ALL,
        objectUniversalIdentifier: PETS,
        fromObjectRecordsPermissions: PETS_READ,
        toObjectRecordsPermissions: undefined,
      }),
    ).toEqual([
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    ]);
  });

  it('allows adding actions beyond the request', () => {
    expect(
      getErrorCodes({
        objectUniversalIdentifier: PETS,
        fromObjectRecordsPermissions: PETS_READ,
        toObjectRecordsPermissions: {
          ...PETS_READ,
          canUpdateObjectRecords: true,
        },
      }),
    ).toEqual([]);
  });

  it('allows a requested action that is still pending to stay off', () => {
    expect(
      getErrorCodes({
        objectUniversalIdentifier: PETS,
        fromObjectRecordsPermissions: undefined,
        toObjectRecordsPermissions: {
          ...PETS_CLEARED,
          canUpdateObjectRecords: true,
        },
      }),
    ).toEqual([]);
  });

  it('allows turning a role-wide switch on and off when the app does not request it', () => {
    expect(
      getErrorCodes({
        fromRoleRecordsSwitches: READ_ALL,
        toRoleRecordsSwitches: NO_RECORDS,
      }),
    ).toEqual([]);
  });

  it('refuses turning off a role-wide switch the app requests', () => {
    const requestingReadAll = {
      byUniversalIdentifier: {
        'requested-role': {
          ...flatRoleMaps.byUniversalIdentifier['requested-role'],
          ...READ_ALL,
        },
      },
    } as unknown as UniversalFlatEntityMaps<UniversalFlatRole>;

    expect(
      getErrorCodes({
        flatRoleMaps: requestingReadAll,
        fromRoleRecordsSwitches: READ_ALL,
        toRoleRecordsSwitches: NO_RECORDS,
      }),
    ).toEqual([
      PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    ]);
  });
});
