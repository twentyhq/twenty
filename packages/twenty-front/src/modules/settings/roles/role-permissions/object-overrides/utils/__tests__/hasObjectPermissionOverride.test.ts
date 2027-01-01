import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';

describe('hasObjectPermissionOverride', () => {
  const role = {
    recordsPermissions: {
      objects: [
        { objectUniversalIdentifier: 'company', canReadAllRecords: true },
        { objectUniversalIdentifier: 'note', unreadableFields: ['title'] },
        {
          objectUniversalIdentifier: 'person',
          unreadableFields: [],
          rowLevelRecordsPermissions: [],
        },
      ],
    },
  };

  it.each(['company', 'note'])(
    'should list an object with its own access: %s',
    (objectUniversalIdentifier) => {
      expect(
        hasObjectPermissionOverride({ role, objectUniversalIdentifier }),
      ).toBe(true);
    },
  );

  it.each(['person', 'task'])(
    'should not list an object that only inherits: %s',
    (objectUniversalIdentifier) => {
      expect(
        hasObjectPermissionOverride({ role, objectUniversalIdentifier }),
      ).toBe(false);
    },
  );
});
