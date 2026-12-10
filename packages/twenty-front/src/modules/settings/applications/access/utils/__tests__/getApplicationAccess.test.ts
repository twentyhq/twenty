import { getApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';
import { toggleApplicationAccessValue } from '@/settings/applications/access/utils/toggleApplicationAccessValue';

const NONE = {
  read: false,
  create: false,
  update: false,
  softDelete: false,
  destroy: false,
};

const NO_RECORDS_PERMISSIONS = {
  canReadAllRecords: false,
  canCreateAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
};

const grantRole = {
  __typename: 'Role' as const,
  id: 'grant-role-id',
  canReadAllObjectRecords: false,
  canCreateAllObjectRecords: false,
  canUpdateAllObjectRecords: false,
  canSoftDeleteAllObjectRecords: false,
  canDestroyAllObjectRecords: false,
  objectPermissions: [
    {
      __typename: 'ObjectPermission' as const,
      objectMetadataId: 'person-id',
      canReadObjectRecords: true,
      canCreateObjectRecords: null,
      canUpdateObjectRecords: true,
      canSoftDeleteObjectRecords: null,
      canDestroyObjectRecords: null,
    },
    {
      __typename: 'ObjectPermission' as const,
      objectMetadataId: 'pet-id',
      canReadObjectRecords: true,
      canCreateObjectRecords: true,
      canUpdateObjectRecords: null,
      canSoftDeleteObjectRecords: null,
      canDestroyObjectRecords: null,
    },
  ],
};

const requestedPermissions = {
  recordsPermissions: {
    ...NO_RECORDS_PERMISSIONS,
    objects: [
      {
        ...NO_RECORDS_PERMISSIONS,
        objectMetadataId: 'person-id',
        objectUniversalIdentifier: 'person',
        canReadAllRecords: true,
      },
    ],
  },
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllAgentChatChannels: false,
  permissionFlagUniversalIdentifiers: [],
};

describe('getApplicationAccess', () => {
  it('tells what the app asked for from what the admin added', () => {
    const access = getApplicationAccess({ grantRole, requestedPermissions });

    expect(access.allObjects).toEqual({ granted: NONE, requested: NONE });
    expect(access.objects).toEqual([
      {
        objectMetadataId: 'person-id',
        granted: { ...NONE, read: true, update: true },
        requested: { ...NONE, read: true },
      },
      {
        objectMetadataId: 'pet-id',
        granted: { ...NONE, read: true, create: true },
        requested: NONE,
      },
    ]);
  });
});

describe('toggleApplicationAccessValue', () => {
  it('turns read on with any other action', () => {
    expect(
      toggleApplicationAccessValue({
        values: NONE,
        requested: NONE,
        column: 'update',
      }),
    ).toEqual({ ...NONE, read: true, update: true });
  });

  it('turning read off keeps only what the app asks for', () => {
    expect(
      toggleApplicationAccessValue({
        values: { ...NONE, read: true, update: true },
        requested: NONE,
        column: 'read',
      }),
    ).toEqual(NONE);
  });
});
