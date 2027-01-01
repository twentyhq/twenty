import { type RoleManifest } from 'twenty-shared/application';

import { fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-records-permissions.util';
import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { buildRoleDocumentFromToFlatEntityMaps } from 'src/engine/metadata-modules/role/utils/build-role-document-from-to-flat-entity-maps.util';

const WORKSPACE_CUSTOM_APPLICATION = '20202020-0000-4000-8000-000000000001';
const STORED_DATE = '2026-01-01T00:00:00.000Z';
const NOW = '2026-12-23T00:00:00.000Z';

const STORED_ROLE = {
  roleManifest: {
    universalIdentifier: 'role',
    label: 'Admin',
    canUpdateAllSettings: false,
    recordsPermissions: {
      objects: [
        {
          objectUniversalIdentifier: 'company',
          canReadAllRecords: true,
          rowLevelRecordsPermissions: [
            {
              universalIdentifier: 'stored-rule',
              canReadRecords: true,
              predicates: [],
              predicateGroups: [],
            },
          ],
        },
      ],
    },
  },
  applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  now: STORED_DATE,
};

const {
  objectPermissions: [storedObjectPermission],
  rules: [STORED_RULE],
} = fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow(STORED_ROLE);

const STORED_OBJECT_PERMISSION = {
  ...storedObjectPermission,
  universalIdentifier: 'stored-object-permission',
};

const STORED_FLAT_ROLE = {
  ...fromRoleManifestToUniversalFlatRole(STORED_ROLE),
  applicationUniversalIdentifier: 'twenty-standard-application',
  isEditable: false,
  objectPermissionUniversalIdentifiers: ['stored-object-permission'],
  rowLevelPermissionRuleUniversalIdentifiers: ['stored-rule'],
};

const FLAT_ENTITY_MAPS = {
  ...createEmptyAllFlatEntityMaps(),
  flatObjectPermissionMaps: {
    byUniversalIdentifier: {
      'stored-object-permission': STORED_OBJECT_PERMISSION,
    },
  },
  flatRowLevelPermissionRuleMaps: {
    byUniversalIdentifier: { 'stored-rule': STORED_RULE },
  },
};

const ROLE_MANIFEST: RoleManifest = {
  universalIdentifier: 'role',
  label: 'Admin',
  canUpdateAllSettings: true,
  recordsPermissions: {
    canReadAllRecords: true,
    objects: [
      {
        objectUniversalIdentifier: 'company',
        canReadAllRecords: false,
      },
    ],
  },
};

const build = (canWriteRowLevelPermissions: boolean) =>
  buildRoleDocumentFromToFlatEntityMaps({
    roleManifest: ROLE_MANIFEST,
    existingFlatRole: STORED_FLAT_ROLE,
    flatEntityMaps: FLAT_ENTITY_MAPS,
    workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    canWriteRowLevelPermissions,
    now: NOW,
  });

describe('buildRoleDocumentFromToFlatEntityMaps', () => {
  it('keeps the identity, owner and creation date of what is stored', () => {
    const fromTo = build(true);

    expect(fromTo.flatRoleMaps?.to.byUniversalIdentifier['role']).toMatchObject(
      {
        applicationUniversalIdentifier: 'twenty-standard-application',
        isEditable: false,
        canUpdateAllSettings: true,
        createdAt: STORED_DATE,
      },
    );
    expect(
      Object.values(
        fromTo.flatObjectPermissionMaps?.to.byUniversalIdentifier ?? {},
      ),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'stored-object-permission',
        canReadObjectRecords: false,
        createdAt: STORED_DATE,
      }),
    ]);
  });

  it('removes what the document no longer declares', () => {
    expect(
      build(true).flatRowLevelPermissionRuleMaps?.to.byUniversalIdentifier,
    ).toEqual({});
  });

  it('keeps stored row level rules when they cannot be written', () => {
    expect(
      build(false).flatRowLevelPermissionRuleMaps?.to.byUniversalIdentifier,
    ).toEqual({ 'stored-rule': STORED_RULE });
  });
});
