import { getObjectOverrideConstraints } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOverrideConstraints';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';

const applicationGrantConstraints = {
  requestedRole: {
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
  grantedRole: {
    recordsPermissions: {
      objects: [
        { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
      ],
    },
  },
  requiredReason: 'Requested by Lead enricher',
};

describe('getObjectOverrideConstraints', () => {
  it('requires what the app asks for and was granted, not what is pending', () => {
    expect(
      getObjectOverrideConstraints({
        applicationGrantConstraints,
        objectUniversalIdentifier: COMPANY,
      }),
    ).toEqual({
      requiredOperations: ['canReadAllRecords'],
      requiredReason: 'Requested by Lead enricher',
      isRequestedObject: true,
    });
  });

  it('requires nothing on an object the app does not ask for', () => {
    expect(
      getObjectOverrideConstraints({
        applicationGrantConstraints,
        objectUniversalIdentifier: PERSON,
      }),
    ).toMatchObject({ requiredOperations: [], isRequestedObject: false });
  });
});
