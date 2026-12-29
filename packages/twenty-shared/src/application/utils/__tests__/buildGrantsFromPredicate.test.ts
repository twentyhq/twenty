import { type RoleGrant } from '@/application/roleGrantType';
import { buildGrantsFromPredicate } from '@/application/utils/buildGrantsFromPredicate';
import { fastDeepEqual } from '@/utils/json/fast-deep-equal';

const COMPANY = 'company';
const PET = 'pet';
const LINEAR = 'linear';
const SLACK = 'slack';

const keepOnly =
  (...keptGrants: RoleGrant[]) =>
  (grant: RoleGrant) =>
    keptGrants.some((keptGrant) => fastDeepEqual(keptGrant, grant));

const readAll: RoleGrant = {
  type: 'ALL_OBJECT_RECORDS',
  action: 'canReadAllRecords',
};

const readObject = (objectUniversalIdentifier: string): RoleGrant => ({
  type: 'OBJECT_RECORDS',
  objectUniversalIdentifier,
  action: 'canReadAllRecords',
});

const objectsOf = (args: Parameters<typeof buildGrantsFromPredicate>[0]) =>
  buildGrantsFromPredicate(args).recordsPermissions?.objects;

describe('buildGrantsFromPredicate', () => {
  it('grants nothing when the predicate keeps nothing', () => {
    expect(
      buildGrantsFromPredicate({
        requested: {
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          canAccessAllInboxChannels: true,
          canAccessAllApplications: true,
          permissionFlagUniversalIdentifiers: ['flag'],
          recordsPermissions: { canReadAllRecords: true },
        },
        granted: {},
        isKept: () => false,
      }),
    ).toEqual({
      recordsPermissions: {
        canReadAllRecords: false,
        canCreateAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        objects: [],
      },
      canUpdateAllSettings: false,
      canAccessAllTools: false,
      canAccessAllInboxChannels: false,
      canAccessAllApplications: false,
      applicationPermissions: [],
      permissionFlagUniversalIdentifiers: [],
    });
  });

  it('turns each kept role-wide grant on independently of what was requested', () => {
    expect(
      buildGrantsFromPredicate({
        requested: {},
        granted: {},
        isKept: keepOnly(
          readAll,
          { type: 'ALL_TOOLS' },
          { type: 'ALL_INBOX_CHANNELS' },
        ),
      }),
    ).toMatchObject({
      recordsPermissions: {
        canReadAllRecords: true,
        canUpdateAllRecords: false,
        objects: [],
      },
      canUpdateAllSettings: false,
      canAccessAllTools: true,
      canAccessAllInboxChannels: true,
      canAccessAllApplications: false,
    });
  });

  it('declares only the actions of a granted object that differ from the role', () => {
    expect(
      objectsOf({
        requested: {},
        granted: {
          recordsPermissions: {
            objects: [{ objectUniversalIdentifier: PET }],
          },
        },
        isKept: keepOnly(readObject(PET)),
      }),
    ).toEqual([{ objectUniversalIdentifier: PET, canReadAllRecords: true }]);
  });

  it('declares an object action as off when the role-wide one is kept', () => {
    expect(
      objectsOf({
        requested: {},
        granted: {
          recordsPermissions: {
            objects: [{ objectUniversalIdentifier: PET }],
          },
        },
        isKept: keepOnly(readAll),
      }),
    ).toEqual([{ objectUniversalIdentifier: PET, canReadAllRecords: false }]);
  });

  it('leaves out a granted object that matches the role', () => {
    expect(
      objectsOf({
        requested: {},
        granted: {
          recordsPermissions: {
            objects: [
              { objectUniversalIdentifier: PET, canReadAllRecords: true },
            ],
          },
        },
        isKept: keepOnly(readAll, readObject(PET)),
      }),
    ).toEqual([]);
  });

  it('keeps a requested value explicit even when it matches the role', () => {
    expect(
      objectsOf({
        requested: {
          recordsPermissions: {
            objects: [
              { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
            ],
          },
        },
        granted: {},
        isKept: keepOnly(readAll, readObject(COMPANY)),
      }),
    ).toEqual([
      { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
    ]);
  });

  it('keeps the entry and field restrictions of a requested object none of whose actions are kept', () => {
    expect(
      objectsOf({
        requested: {
          recordsPermissions: {
            objects: [
              {
                objectUniversalIdentifier: COMPANY,
                canReadAllRecords: true,
                unreadableFields: ['secret'],
                uneditableFields: ['locked'],
              },
            ],
          },
        },
        granted: {},
        isKept: () => false,
      }),
    ).toEqual([
      {
        objectUniversalIdentifier: COMPANY,
        unreadableFields: ['secret'],
        uneditableFields: ['locked'],
      },
    ]);
  });

  it('merges an object that both sides declare into one entry', () => {
    const objects = [
      { objectUniversalIdentifier: COMPANY, canReadAllRecords: true },
    ];

    expect(
      objectsOf({
        requested: { recordsPermissions: { objects } },
        granted: { recordsPermissions: { objects } },
        isKept: keepOnly(readObject(COMPANY)),
      }),
    ).toEqual(objects);
  });

  it('declares requested applications, and granted ones only where they differ from the role', () => {
    const isKept = keepOnly({
      type: 'APPLICATION',
      applicationUniversalIdentifier: SLACK,
      action: 'canAccessApplication',
    });

    expect(
      buildGrantsFromPredicate({
        requested: {
          applicationPermissions: [
            {
              applicationUniversalIdentifier: LINEAR,
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
          ],
        },
        granted: {
          applicationPermissions: [SLACK, 'unused'].map(
            (applicationUniversalIdentifier) => ({
              applicationUniversalIdentifier,
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            }),
          ),
        },
        isKept,
      }).applicationPermissions,
    ).toEqual([
      {
        applicationUniversalIdentifier: LINEAR,
        canAccessApplication: false,
        canAccessAllPermissionFlags: false,
      },
      {
        applicationUniversalIdentifier: SLACK,
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      },
    ]);
  });

  it('never keeps a permission flag that was not requested', () => {
    expect(
      buildGrantsFromPredicate({
        requested: { permissionFlagUniversalIdentifiers: ['requested-flag'] },
        granted: { permissionFlagUniversalIdentifiers: ['granted-flag'] },
        isKept: () => true,
      }).permissionFlagUniversalIdentifiers,
    ).toEqual(['requested-flag']);
  });
});
