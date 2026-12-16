import { type RoleRecordsPermissionsManifest } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';

import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { buildPermissionSummaryFromRoleManifest as buildPermissionSummaryFromSummaryRole } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';

type TestRole = RoleRecordsPermissionsManifest &
  Omit<PermissionSummaryRole, 'recordsPermissions'>;

const toSummaryRole = ({
  canUpdateAllSettings,
  canAccessAllTools,
  canAccessAllAgentChatChannels,
  permissionFlagUniversalIdentifiers,
  ...recordsPermissions
}: TestRole): PermissionSummaryRole => ({
  canUpdateAllSettings,
  canAccessAllTools,
  canAccessAllAgentChatChannels,
  permissionFlagUniversalIdentifiers,
  recordsPermissions,
});

const buildPermissionSummaryFromRoleManifest = (
  role: TestRole,
  options?: Parameters<typeof buildPermissionSummaryFromSummaryRole>[1],
) => buildPermissionSummaryFromSummaryRole(toSummaryRole(role), options);

const baseRole: TestRole = {};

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

const getLabels = (
  role: TestRole,
  options?: Parameters<typeof buildPermissionSummaryFromRoleManifest>[1],
) =>
  buildPermissionSummaryFromRoleManifest(role, options).map(
    ({ label }) => label,
  );

const getDetails = (
  role: TestRole,
  options?: Parameters<typeof buildPermissionSummaryFromRoleManifest>[1],
) =>
  buildPermissionSummaryFromRoleManifest(role, options).map(
    ({ details }) => details?.items,
  );

describe('buildPermissionSummaryFromRoleManifest', () => {
  it('returns nothing for a role without permissions', () => {
    expect(buildPermissionSummaryFromRoleManifest(baseRole)).toEqual([]);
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
      expect(getLabels({ ...baseRole, ...permissions })).toEqual([
        expectedLabel,
      ]);
    });

    it('lists object-level grants that go beyond the all-record access', () => {
      expect(
        getLabels(
          {
            ...baseRole,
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
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual(['Read all records', 'Write 1 object', 'Delete 1 object']);
    });

    it('does not repeat object-level grants already covered by the all-record access', () => {
      expect(
        getLabels(
          {
            ...baseRole,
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
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual(['Read and write all records']);
    });

    it('lists an object update grant when the all-record access only creates', () => {
      expect(
        getLabels(
          {
            ...baseRole,
            canCreateAllRecords: true,
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
                canUpdateAllRecords: true,
              },
            ],
          },
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual(['Write all records', 'Write 1 object']);
    });
  });

  describe('object-level permissions', () => {
    it('counts the objects and groups them by access level', () => {
      expect(
        getLabels(
          {
            ...baseRole,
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
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual(['Read and write 2 objects', 'Read 1 object']);
    });

    it('counts objects whose label is unknown too', () => {
      expect(
        getLabels(
          {
            ...baseRole,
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
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual(['Read 3 objects']);
    });

    it('does not resolve object labels from Object prototype properties', () => {
      expect(
        getDetails(
          {
            ...baseRole,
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
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual([['Person', '2 other objects']]);
    });

    it('lists the singular labels of the resolved objects as details', () => {
      const [item] = buildPermissionSummaryFromRoleManifest(
        {
          ...baseRole,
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
        { objectLabelsByUniversalIdentifier },
      );

      expect(item.label).toBe('Read 3 objects');
      expect(item.details).toEqual({
        title: 'Read 3 object records:',
        items: ['Person', 'Company', '1 other object'],
      });
    });

    it('has no details when no object label is resolved', () => {
      const [item] = buildPermissionSummaryFromRoleManifest({
        ...baseRole,
        objects: [
          {
            universalIdentifier: 'perm-1',
            objectUniversalIdentifier: 'unknown-object-1',
            canReadAllRecords: true,
          },
        ],
      });

      expect(item.label).toBe('Read 1 object');
      expect(item.details).toBeUndefined();
    });

    it('leaves out grants on objects the application defines itself', () => {
      const [item, ...otherItems] = buildPermissionSummaryFromRoleManifest(
        {
          ...baseRole,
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
        {
          objectLabelsByUniversalIdentifier,
          appObjectUniversalIdentifiers: new Set([
            APP_OBJECT_UNIVERSAL_IDENTIFIER,
          ]),
        },
      );

      expect(otherItems).toEqual([]);
      expect(item.label).toBe('Read 1 object');
      expect(item.details).toEqual({
        title: 'Read 1 object record:',
        items: ['Person'],
      });
    });

    it('requests nothing when the role only grants access to its own objects', () => {
      expect(
        buildPermissionSummaryFromRoleManifest(
          {
            ...baseRole,
            objects: [
              {
                universalIdentifier: 'perm-1',
                objectUniversalIdentifier: APP_OBJECT_UNIVERSAL_IDENTIFIER,
                canReadAllRecords: true,
                canUpdateAllRecords: true,
              },
            ],
          },
          {
            appObjectUniversalIdentifiers: new Set([
              APP_OBJECT_UNIVERSAL_IDENTIFIER,
            ]),
          },
        ),
      ).toEqual([]);
    });

    it('falls back to a count when no labels are provided at all', () => {
      expect(
        getLabels({
          ...baseRole,
          objects: [
            {
              universalIdentifier: 'perm-1',
              objectUniversalIdentifier: 'obj-1',
              canReadAllRecords: true,
              canSoftDeleteAllRecords: true,
            },
          ],
        }),
      ).toEqual(['Read and delete 1 object']);
    });

    it('skips object permissions that grant nothing and deduplicates objects', () => {
      expect(
        getLabels(
          {
            ...baseRole,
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
          { objectLabelsByUniversalIdentifier },
        ),
      ).toEqual(['Delete 1 object']);
    });
  });

  describe('permission flags', () => {
    it('labels every system permission flag', () => {
      const labels = getLabels({
        ...baseRole,
        permissionFlagUniversalIdentifiers: Object.values(SystemPermissionFlag),
      });

      expect(labels).toHaveLength(Object.values(SystemPermissionFlag).length);
      expect(new Set(labels).size).toBe(labels.length);
      expect(labels).toEqual(
        expect.arrayContaining([
          'Upload files',
          'Install and manage workspace apps',
          'Manage own app preferences and accounts',
          'Run AI agents and start AI chats',
          'Manage billing',
          'Manage MCP, API keys, and webhooks',
        ]),
      );
    });

    it('deduplicates repeated flags and ignores unknown ones', () => {
      expect(
        getLabels({
          ...baseRole,
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.WORKFLOWS,
            SystemPermissionFlag.WORKFLOWS,
            'unknown-flag-00000000-0000-0000-0000-000000000000',
          ],
        }),
      ).toEqual(['Manage workflows']);
    });

    it('ignores identifiers that name Object prototype properties', () => {
      expect(
        getLabels({
          ...baseRole,
          permissionFlagUniversalIdentifiers: [
            'constructor',
            'toString',
            '__proto__',
            SystemPermissionFlag.WORKFLOWS,
          ],
        }),
      ).toEqual(['Manage workflows']);
    });
  });

  describe('ordering', () => {
    it('lists records, data model, settings, tools, then other flags', () => {
      expect(
        getLabels({
          ...baseRole,
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          canUpdateAllSettings: true,
          canAccessAllTools: true,
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.WORKFLOWS,
            SystemPermissionFlag.DATA_MODEL,
          ],
        }),
      ).toEqual([
        'Read and write all records',
        'Read and write data model configuration',
        'Update all workspace settings',
        'Use all tools',
        'Manage workflows',
      ]);
    });

    it('treats explicit false values as no permission', () => {
      expect(
        getLabels({
          ...baseRole,
          canReadAllRecords: false,
          canUpdateAllRecords: false,
          canSoftDeleteAllRecords: false,
          canDestroyAllRecords: false,
          canUpdateAllSettings: false,
          canAccessAllTools: false,
          objects: [],
          permissionFlagUniversalIdentifiers: [],
        }),
      ).toEqual([]);
    });
  });
});
