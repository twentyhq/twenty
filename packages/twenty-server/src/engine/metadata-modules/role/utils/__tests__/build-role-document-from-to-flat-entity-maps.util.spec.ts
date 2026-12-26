import { type RoleManifest } from 'twenty-shared/application';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { buildRoleDocumentFromToFlatEntityMaps } from 'src/engine/metadata-modules/role/utils/build-role-document-from-to-flat-entity-maps.util';

const WORKSPACE_CUSTOM_APPLICATION = '20202020-0000-4000-8000-000000000001';
const STORED_DATE = '2026-01-01T00:00:00.000Z';
const NOW = '2026-12-23T00:00:00.000Z';

const toFlatEntityMaps = (flatEntities: { universalIdentifier: string }[]) => ({
  byUniversalIdentifier: Object.fromEntries(
    flatEntities.map((flatEntity) => [
      flatEntity.universalIdentifier,
      flatEntity,
    ]),
  ),
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
});

const STORED_OBJECT_PERMISSION = {
  universalIdentifier: 'stored-object-permission',
  applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  roleUniversalIdentifier: 'role',
  objectMetadataUniversalIdentifier: 'company',
  canReadObjectRecords: true,
  canCreateObjectRecords: null,
  canUpdateObjectRecords: null,
  canSoftDeleteObjectRecords: null,
  canDestroyObjectRecords: null,
  createdAt: STORED_DATE,
  updatedAt: STORED_DATE,
};

const STORED_RULE = {
  universalIdentifier: 'stored-rule',
  applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
  roleUniversalIdentifier: 'role',
  objectMetadataUniversalIdentifier: 'company',
  canReadRecords: true,
  canCreateRecords: false,
  canUpdateRecords: false,
  canSoftDeleteRecords: false,
  canDestroyRecords: false,
  createdAt: STORED_DATE,
  updatedAt: STORED_DATE,
};

const STORED_FLAT_ROLE = {
  universalIdentifier: 'role',
  applicationUniversalIdentifier: 'twenty-standard-application',
  isEditable: false,
  isSystemSideEffect: false,
  canBeAssignedToApplications: false,
  canUpdateAllSettings: false,
  createdAt: STORED_DATE,
  objectPermissionUniversalIdentifiers: ['stored-object-permission'],
  fieldPermissionUniversalIdentifiers: [],
  rowLevelPermissionRuleUniversalIdentifiers: ['stored-rule'],
  rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
  rowLevelPermissionPredicateUniversalIdentifiers: [],
  rolePermissionFlagUniversalIdentifiers: [],
  roleApplicationUniversalIdentifiers: [],
} as unknown as FlatRole;

const FLAT_ENTITY_MAPS = {
  flatRoleMaps: toFlatEntityMaps([STORED_FLAT_ROLE]),
  flatObjectPermissionMaps: toFlatEntityMaps([STORED_OBJECT_PERMISSION]),
  flatFieldPermissionMaps: toFlatEntityMaps([]),
  flatRowLevelPermissionRuleMaps: toFlatEntityMaps([STORED_RULE]),
  flatRowLevelPermissionPredicateGroupMaps: toFlatEntityMaps([]),
  flatRowLevelPermissionPredicateMaps: toFlatEntityMaps([]),
  flatRolePermissionFlagMaps: toFlatEntityMaps([]),
  flatRoleApplicationMaps: toFlatEntityMaps([]),
  flatObjectMetadataMaps: toFlatEntityMaps([]),
} as unknown as Parameters<
  typeof buildRoleDocumentFromToFlatEntityMaps
>[0]['flatEntityMaps'] &
  Pick<AllFlatEntityMaps, 'flatObjectMetadataMaps'>;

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
