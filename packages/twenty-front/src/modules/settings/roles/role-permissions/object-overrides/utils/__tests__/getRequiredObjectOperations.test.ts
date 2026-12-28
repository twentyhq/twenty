import { getRequiredObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRequiredObjectOperations';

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

describe('getRequiredObjectOperations', () => {
  it('requires what the app asks for and was granted, not what is pending', () => {
    expect(
      getRequiredObjectOperations({
        applicationGrantConstraints,
        objectUniversalIdentifier: COMPANY,
      }),
    ).toEqual(['canReadAllRecords']);
  });

  it('requires nothing on an object the app does not ask for', () => {
    expect(
      getRequiredObjectOperations({
        applicationGrantConstraints,
        objectUniversalIdentifier: PERSON,
      }),
    ).toEqual([]);
  });
});
