import { SystemPermissionFlag } from 'twenty-shared/constants';
import { IconHierarchy, IconSettingsAutomation } from 'twenty-ui/icon';

import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { buildPermissionSummaryFromRoleManifest as buildPermissionSummaryFromSummaryRole } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';

type TestSummaryOptions = Partial<PermissionSummaryRole> &
  Omit<
    Parameters<typeof buildPermissionSummaryFromSummaryRole>[0],
    'defaultRole' | 'permissionFlags'
  >;

const TWENTY_APPLICATION_ID = 'a1b2c3d4-0000-4000-8000-0000000000c1';

const permissionFlags = [
  {
    universalIdentifier: SystemPermissionFlag.DATA_MODEL,
    label: 'Data Model',
    description: 'Edit data structure and fields',
    Icon: IconHierarchy,
    permissionType: 'settings',
  },
  {
    universalIdentifier: SystemPermissionFlag.WORKFLOWS,
    label: 'Workflows',
    description: 'Manage workflows',
    Icon: IconSettingsAutomation,
    permissionType: 'settings',
  },
  {
    universalIdentifier: SystemPermissionFlag.UPLOAD_FILE,
    label: 'Upload Files',
    description: '',
    Icon: IconSettingsAutomation,
    permissionType: 'tool',
  },
].map((permissionFlag) => ({
  ...permissionFlag,
  applicationId: TWENTY_APPLICATION_ID,
  isRelevantForUsers: true,
  isRelevantForAgents: true,
  isRelevantForApiKeys: true,
}));

const buildPermissionSummaryFromRoleManifest = ({
  objectLabelsByUniversalIdentifier,
  applicationNamesByUniversalIdentifier,
  appObjectUniversalIdentifiers,
  ...role
}: TestSummaryOptions) =>
  buildPermissionSummaryFromSummaryRole({
    defaultRole: { recordsPermissions: {}, ...role },
    permissionFlags,
    objectLabelsByUniversalIdentifier,
    applicationNamesByUniversalIdentifier,
    appObjectUniversalIdentifiers,
  });

const PERSON_OBJECT_UNIVERSAL_IDENTIFIER =
  '20202020-e674-48e5-a542-72570eee7213';
const COMPANY_OBJECT_UNIVERSAL_IDENTIFIER =
  '20202020-b374-4779-a561-80086cb2e17f';
const TASK_OBJECT_UNIVERSAL_IDENTIFIER = '20202020-1ba1-48ba-bc83-ef7e5990ed10';
const APP_OBJECT_UNIVERSAL_IDENTIFIER = 'a1b2c3d4-0000-4000-8000-0000000000a1';

const objectLabelsByUniversalIdentifier = {
  [PERSON_OBJECT_UNIVERSAL_IDENTIFIER]: 'Person',
  [COMPANY_OBJECT_UNIVERSAL_IDENTIFIER]: 'Company',
  [TASK_OBJECT_UNIVERSAL_IDENTIFIER]: 'Task',
};

const getLabels = (options: TestSummaryOptions) =>
  buildPermissionSummaryFromRoleManifest(options).map(({ label }) => label);

const getDetails = (options: TestSummaryOptions) =>
  buildPermissionSummaryFromRoleManifest(options).map(
    ({ details }) => details?.items,
  );

describe('buildPermissionSummaryFromRoleManifest', () => {
  it('shows create access to an object the role cannot update', () => {
    expect(
      getLabels({
        recordsPermissions: {
          objects: [
            {
              objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
              canCreateAllRecords: true,
              canUpdateAllRecords: false,
            },
          ],
        },
      }),
    ).toEqual(['Write 1 object']);
  });

  it('shows what a record-level rule grants on an object', () => {
    expect(
      getLabels({
        recordsPermissions: {
          objects: [
            {
              objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
              rowLevelRecordsPermissions: [
                {
                  universalIdentifier: 'a1b2c3d4-0000-4000-8000-0000000000b1',
                  canReadRecords: true,
                },
              ],
            },
          ],
        },
      }),
    ).toEqual(['Read 1 object']);
  });

  it('returns nothing for a role without permissions', () => {
    expect(buildPermissionSummaryFromRoleManifest({})).toEqual([]);
  });

  describe('all-record permissions', () => {
    it.each([
      [{ canReadAllRecords: true }, 'Read all records'],
      [{ canUpdateAllRecords: true }, 'Write all records'],
      [{ canSoftDeleteAllRecords: true }, 'Delete all records'],
      [{ canDestroyAllRecords: true }, 'Delete all records'],
      [
        { canReadAllRecords: true, canUpdateAllRecords: true },
        'Read and write all records',
      ],
      [
        { canReadAllRecords: true, canSoftDeleteAllRecords: true },
        'Read and delete all records',
      ],
      [
        {
          canUpdateAllRecords: true,
          canDestroyAllRecords: true,
        },
        'Write and delete all records',
      ],
      [
        {
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          canSoftDeleteAllRecords: true,
        },
        'Read, write, and delete all records',
      ],
    ])('summarizes %o as "%s"', (permissions, expectedLabel) => {
      expect(getLabels({ recordsPermissions: permissions })).toEqual([
        expectedLabel,
      ]);
    });

    it('lists object-level grants that go beyond the all-record access', () => {
      expect(
        getLabels({
          recordsPermissions: {
            canReadAllRecords: true,
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canUpdateAllRecords: true,
              },
              {
                universalIdentifier: 'perm-2',
                objectUniversalIdentifier: TASK_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canDestroyAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual(['Read all records', 'Write 1 object', 'Delete 1 object']);
    });

    it('does not repeat object-level grants already covered by the all-record access', () => {
      expect(
        getLabels({
          recordsPermissions: {
            canReadAllRecords: true,
            canUpdateAllRecords: true,
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canUpdateAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual(['Read and write all records']);
    });

    it('lists an object update grant when the all-record access only creates', () => {
      expect(
        getLabels({
          recordsPermissions: {
            canCreateAllRecords: true,
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
                canUpdateAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual(['Write all records', 'Write 1 object']);
    });
  });

  describe('object-level permissions', () => {
    it('counts the objects and groups them by access level', () => {
      expect(
        getLabels({
          recordsPermissions: {
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canUpdateAllRecords: true,
              },
              {
                universalIdentifier: 'perm-2',
                objectUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canUpdateAllRecords: true,
              },
              {
                universalIdentifier: 'perm-3',
                objectUniversalIdentifier: TASK_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual(['Read and write 2 objects', 'Read 1 object']);
    });

    it('counts objects whose label is unknown too', () => {
      expect(
        getLabels({
          recordsPermissions: {
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
              },
              {
                universalIdentifier: 'perm-2',
                objectUniversalIdentifier: 'unknown-object-1',
                canReadAllRecords: true,
              },
              {
                universalIdentifier: 'perm-3',
                objectUniversalIdentifier: 'unknown-object-2',
                canReadAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual(['Read 3 objects']);
    });

    it('does not resolve object labels from Object prototype properties', () => {
      expect(
        getDetails({
          recordsPermissions: {
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
              },
              {
                universalIdentifier: 'perm-2',
                objectUniversalIdentifier: 'constructor',
                canReadAllRecords: true,
              },
              {
                universalIdentifier: 'perm-3',
                objectUniversalIdentifier: 'hasOwnProperty',
                canReadAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual([['Person', '2 other objects']]);
    });

    it('lists the singular labels of the resolved objects as details', () => {
      const [item] = buildPermissionSummaryFromRoleManifest({
        recordsPermissions: {
          objects: [
            {
              universalIdentifier: 'perm-1',
              objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
              canReadAllRecords: true,
            },
            {
              universalIdentifier: 'perm-2',
              objectUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
              canReadAllRecords: true,
            },
            {
              universalIdentifier: 'perm-3',
              objectUniversalIdentifier: 'unknown-object-1',
              canReadAllRecords: true,
            },
          ],
        },
        objectLabelsByUniversalIdentifier,
      });

      expect(item.label).toBe('Read 3 objects');
      expect(item.details).toEqual({
        title: 'Read 3 object records:',
        items: ['Person', 'Company', '1 other object'],
      });
    });

    it('has no details when no object label is resolved', () => {
      const [item] = buildPermissionSummaryFromRoleManifest({
        recordsPermissions: {
          objects: [
            {
              universalIdentifier: 'perm-1',
              objectUniversalIdentifier: 'unknown-object-1',
              canReadAllRecords: true,
            },
          ],
        },
      });

      expect(item.label).toBe('Read 1 object');
      expect(item.details).toBeUndefined();
    });

    it('leaves out grants on objects the application defines itself', () => {
      const [item, ...otherItems] = buildPermissionSummaryFromRoleManifest({
        recordsPermissions: {
          objects: [
            {
              universalIdentifier: 'perm-1',
              objectUniversalIdentifier: APP_OBJECT_UNIVERSAL_IDENTIFIER,
              canReadAllRecords: true,
              canUpdateAllRecords: true,
              canDestroyAllRecords: true,
            },
            {
              universalIdentifier: 'perm-2',
              objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
              canReadAllRecords: true,
            },
          ],
        },
        objectLabelsByUniversalIdentifier,
        appObjectUniversalIdentifiers: new Set([
          APP_OBJECT_UNIVERSAL_IDENTIFIER,
        ]),
      });

      expect(otherItems).toEqual([]);
      expect(item.label).toBe('Read 1 object');
      expect(item.details).toEqual({
        title: 'Read 1 object record:',
        items: ['Person'],
      });
    });

    it('requests nothing when the role only grants access to its own objects', () => {
      expect(
        buildPermissionSummaryFromRoleManifest({
          recordsPermissions: {
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: APP_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canUpdateAllRecords: true,
              },
            ],
          },
          appObjectUniversalIdentifiers: new Set([
            APP_OBJECT_UNIVERSAL_IDENTIFIER,
          ]),
        }),
      ).toEqual([]);
    });

    it('falls back to a count when no labels are provided at all', () => {
      expect(
        getLabels({
          recordsPermissions: {
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: 'obj-1',
                canReadAllRecords: true,
                canSoftDeleteAllRecords: true,
              },
            ],
          },
        }),
      ).toEqual(['Read and delete 1 object']);
    });

    it('skips object permissions that grant nothing and deduplicates objects', () => {
      expect(
        getLabels({
          recordsPermissions: {
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: PERSON_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: false,
                canUpdateAllRecords: false,
              },
              {
                universalIdentifier: 'perm-2',
                objectUniversalIdentifier: TASK_OBJECT_UNIVERSAL_IDENTIFIER,
                canDestroyAllRecords: true,
              },
              {
                universalIdentifier: 'perm-3',
                objectUniversalIdentifier: TASK_OBJECT_UNIVERSAL_IDENTIFIER,
                canDestroyAllRecords: true,
              },
            ],
          },
          objectLabelsByUniversalIdentifier,
        }),
      ).toEqual(['Delete 1 object']);
    });
  });

  describe('permission flags', () => {
    it('describes the requested flags, or names those without a description', () => {
      expect(
        getLabels({
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.UPLOAD_FILE,
            SystemPermissionFlag.DATA_MODEL,
          ],
        }),
      ).toEqual(['Edit data structure and fields', 'Upload Files']);
    });

    it('counts the flags it cannot name instead of hiding them', () => {
      expect(
        getLabels({
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.WORKFLOWS,
            SystemPermissionFlag.WORKFLOWS,
            'unknown-flag-1',
            'unknown-flag-2',
          ],
        }),
      ).toEqual(['Manage workflows', 'Get 2 other permissions']);
    });
  });

  describe('ordering', () => {
    it('lists records, settings, tools, channels, then flags', () => {
      expect(
        getLabels({
          recordsPermissions: {
            canReadAllRecords: true,
            canUpdateAllRecords: true,
          },
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          canAccessAllInboxChannels: true,
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.WORKFLOWS,
            SystemPermissionFlag.DATA_MODEL,
          ],
        }),
      ).toEqual([
        'Read and write all records',
        'Update all workspace settings',
        'Use all tools',
        'Read and reply in all channels',
        'Edit data structure and fields',
        'Manage workflows',
      ]);
    });

    it('lists app access after the role-wide grants', () => {
      const linearApplicationUniversalIdentifier =
        'b1c2d3e4-0000-4000-8000-0000000000b1';
      const unknownApplicationUniversalIdentifier =
        'b1c2d3e4-0000-4000-8000-0000000000b2';

      expect(
        getLabels({
          canAccessAllApplications: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier:
                linearApplicationUniversalIdentifier,
              canAccessApplication: true,
            },
            {
              applicationUniversalIdentifier:
                unknownApplicationUniversalIdentifier,
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
            {
              applicationUniversalIdentifier:
                linearApplicationUniversalIdentifier,
            },
          ],
          applicationNamesByUniversalIdentifier: {
            [linearApplicationUniversalIdentifier]: 'Linear',
          },
        }),
      ).toEqual([
        'Use all apps with all their permissions',
        'Use Linear',
        `Use ${unknownApplicationUniversalIdentifier} with all its permissions`,
      ]);
    });

    it('treats explicit false values as no permission', () => {
      expect(
        getLabels({
          recordsPermissions: {
            canReadAllRecords: false,
            canUpdateAllRecords: false,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
            objects: [],
          },
          canUpdateAllSettings: false,
          canAccessAllTools: false,
          canAccessAllInboxChannels: false,
          permissionFlagUniversalIdentifiers: [],
        }),
      ).toEqual([]);
    });
  });
});
