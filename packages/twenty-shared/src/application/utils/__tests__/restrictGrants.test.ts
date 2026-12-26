import { restrictGrants } from '@/application/utils/restrictGrants';

const COMPANY = 'company';
const PERSON = 'person';
const LINEAR = 'linear';

describe('restrictGrants', () => {
  it('keeps what both sides grant and declares an object only where it differs from its role', () => {
    expect(
      restrictGrants({
        requested: {
          recordsPermissions: {
            canReadAllRecords: true,
            canUpdateAllRecords: true,
            objects: [
              {
                objectUniversalIdentifier: COMPANY,
                canDestroyAllRecords: true,
              },
            ],
          },
          canAccessAllTools: true,
          permissionFlagUniversalIdentifiers: ['listed-flag', 'other-flag'],
        },
        granted: {
          recordsPermissions: {
            canReadAllRecords: true,
            objects: [
              { objectUniversalIdentifier: PERSON, canUpdateAllRecords: true },
            ],
          },
          permissionFlagUniversalIdentifiers: ['listed-flag'],
        },
      }),
    ).toEqual({
      recordsPermissions: {
        canReadAllRecords: true,
        canCreateAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        objects: [
          { objectUniversalIdentifier: COMPANY },
          {
            objectUniversalIdentifier: PERSON,
            canCreateAllRecords: true,
            canUpdateAllRecords: true,
          },
        ],
      },
      canUpdateAllSettings: false,
      canAccessAllTools: false,
      canAccessAllInboxChannels: false,
      canAccessAllApplications: false,
      applicationPermissions: [],
      permissionFlagUniversalIdentifiers: ['listed-flag'],
    });
  });

  it('declares on the object what a row-level rule reaches', () => {
    const requested = {
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier: COMPANY,
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: 'rule',
                canReadRecords: true,
                canUpdateRecords: true,
              },
            ],
          },
        ],
      },
    };

    expect(
      restrictGrants({ requested, granted: requested }).recordsPermissions
        ?.objects,
    ).toEqual([
      {
        objectUniversalIdentifier: COMPANY,
        canReadAllRecords: true,
        canCreateAllRecords: true,
        canUpdateAllRecords: true,
      },
    ]);
  });

  it('keeps an application entry the request declares and drops one matching the role default', () => {
    expect(
      restrictGrants({
        requested: {
          canAccessAllApplications: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier: LINEAR,
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
          ],
        },
        granted: {
          canAccessAllApplications: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier: 'granted-only',
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
          ],
        },
      }).applicationPermissions,
    ).toEqual([
      {
        applicationUniversalIdentifier: LINEAR,
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      },
    ]);
  });
});
