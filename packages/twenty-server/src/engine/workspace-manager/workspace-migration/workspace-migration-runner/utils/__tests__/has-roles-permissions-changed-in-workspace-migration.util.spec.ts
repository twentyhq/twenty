import { FieldMetadataType } from 'twenty-shared/types';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { hasRolesPermissionsChangedInWorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/has-roles-permissions-changed-in-workspace-migration.util';

const hasChanged = (action: object) =>
  hasRolesPermissionsChangedInWorkspaceMigration({
    actions: [action as AllUniversalWorkspaceMigrationAction],
    flatFieldMetadataMaps: undefined,
  });

describe('hasRolesPermissionsChangedInWorkspaceMigration', () => {
  it.each([
    'role',
    'objectPermission',
    'fieldPermission',
    'permissionFlag',
    'rolePermissionFlag',
    'rowLevelPermissionRule',
    'rowLevelPermissionPredicate',
    'rowLevelPermissionPredicateGroup',
    'objectMetadata',
  ])('should be true when a %s changes', (metadataName) => {
    expect(hasChanged({ type: 'update', metadataName })).toBe(true);
  });

  it.each(['webhook', 'roleTarget', 'agent', 'view'])(
    'should be false when a %s is created',
    (metadataName) => {
      expect(hasChanged({ type: 'create', metadataName })).toBe(false);
    },
  );

  it.each([
    { fieldType: FieldMetadataType.TEXT, expected: false },
    { fieldType: FieldMetadataType.MORPH_RELATION, expected: true },
  ])(
    'should be $expected when a $fieldType field is created',
    ({ fieldType, expected }) => {
      expect(
        hasChanged({
          type: 'create',
          metadataName: 'fieldMetadata',
          flatEntities: [{ type: fieldType }],
        }),
      ).toBe(expected);
    },
  );

  it('should be true when a field is deleted', () => {
    expect(hasChanged({ type: 'delete', metadataName: 'fieldMetadata' })).toBe(
      true,
    );
  });
});
