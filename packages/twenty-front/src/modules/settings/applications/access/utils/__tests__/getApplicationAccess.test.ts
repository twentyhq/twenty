import { getApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';
import { getNextApplicationAccessOperations } from '@/settings/applications/access/utils/getNextApplicationAccessOperations';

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

    expect(access.allObjects).toEqual({ granted: [], required: [] });
    expect(access.objects).toEqual([
      {
        objectMetadataId: 'person-id',
        granted: ['canReadObjectRecords', 'canUpdateObjectRecords'],
        required: ['canReadObjectRecords'],
      },
      {
        objectMetadataId: 'pet-id',
        granted: ['canReadObjectRecords'],
        required: [],
      },
    ]);
  });
});

describe('getNextApplicationAccessOperations', () => {
  it('turns read on with any other action', () => {
    expect(
      getNextApplicationAccessOperations({
        access: { granted: [], required: [] },
        nextOperations: ['canUpdateObjectRecords'],
      }),
    ).toEqual(['canReadObjectRecords', 'canUpdateObjectRecords']);
  });

  it('keeps what the app asks for when read is turned off', () => {
    expect(
      getNextApplicationAccessOperations({
        access: {
          granted: ['canReadObjectRecords', 'canUpdateObjectRecords'],
          required: ['canReadObjectRecords'],
        },
        nextOperations: ['canUpdateObjectRecords'],
      }),
    ).toEqual(['canReadObjectRecords']);
  });

  it('does not grant a pending action', () => {
    expect(
      getNextApplicationAccessOperations({
        access: {
          granted: ['canReadObjectRecords'],
          required: ['canReadObjectRecords', 'canDestroyObjectRecords'],
        },
        nextOperations: ['canReadObjectRecords', 'canSoftDeleteObjectRecords'],
      }),
    ).toEqual(['canReadObjectRecords', 'canSoftDeleteObjectRecords']);
  });
});
