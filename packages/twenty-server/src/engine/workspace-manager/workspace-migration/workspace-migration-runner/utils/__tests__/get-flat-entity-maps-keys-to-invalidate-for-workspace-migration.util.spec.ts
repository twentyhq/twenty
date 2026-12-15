import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { getFlatEntityMapsKeysToInvalidateForWorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-flat-entity-maps-keys-to-invalidate-for-workspace-migration.util';

const buildAction = (
  action: Partial<AllUniversalWorkspaceMigrationAction> &
    Pick<AllUniversalWorkspaceMigrationAction, 'type' | 'metadataName'>,
): AllUniversalWorkspaceMigrationAction =>
  action as AllUniversalWorkspaceMigrationAction;

describe('getFlatEntityMapsKeysToInvalidateForWorkspaceMigration', () => {
  it('invalidates only the view field map for a viewField reorder', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'update',
        metadataName: 'viewField',
        universalIdentifier: 'view-field-1',
        update: { position: 2 },
      }),
    ]);

    expect(result).toEqual(['flatViewFieldMaps']);
  });

  it('invalidates the view field group map when a viewField update moves it between groups', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'update',
        metadataName: 'viewField',
        universalIdentifier: 'view-field-1',
        update: {
          position: 2,
          viewFieldGroupUniversalIdentifier: 'view-field-group-1',
        },
      }),
    ]);

    expect(result.sort()).toEqual(
      ['flatViewFieldGroupMaps', 'flatViewFieldMaps'].sort(),
    );
    expect(result).not.toContain('flatObjectMetadataMaps');
    expect(result).not.toContain('flatFieldMetadataMaps');
  });

  it('invalidates the related view-side maps but not object metadata when a viewField is created', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'create',
        metadataName: 'viewField',
      }),
    ]);

    expect(result.sort()).toEqual(
      [
        'flatFieldMetadataMaps',
        'flatViewFieldGroupMaps',
        'flatViewFieldMaps',
        'flatViewMaps',
      ].sort(),
    );
    expect(result).not.toContain('flatObjectMetadataMaps');
  });

  it('invalidates the related view-side maps but not object metadata when a viewField is deleted', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'delete',
        metadataName: 'viewField',
        universalIdentifier: 'view-field-1',
      }),
    ]);

    expect(result.sort()).toEqual(
      [
        'flatFieldMetadataMaps',
        'flatViewFieldGroupMaps',
        'flatViewFieldMaps',
        'flatViewMaps',
      ].sort(),
    );
    expect(result).not.toContain('flatObjectMetadataMaps');
  });

  it('invalidates only the field metadata map for a non-relation field update', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'update',
        metadataName: 'fieldMetadata',
        universalIdentifier: 'field-1',
        update: { label: 'Renamed' },
      }),
    ]);

    expect(result).toEqual(['flatFieldMetadataMaps']);
  });

  it('invalidates field, object and permission maps when an object is created (bundled fields and default permissions)', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'create',
        metadataName: 'objectMetadata',
      }),
    ]);

    expect(result).toContain('flatObjectMetadataMaps');
    expect(result).toContain('flatFieldMetadataMaps');
    expect(result).toContain('flatObjectPermissionMaps');
    expect(result).toContain('flatFieldPermissionMaps');
  });

  it('invalidates object and field metadata maps on an index update (id re-key and isUnique derivation)', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'update',
        metadataName: 'index',
        universalIdentifier: 'index-1',
        update: {},
      }),
    ]);

    expect(result.sort()).toEqual(
      [
        'flatFieldMetadataMaps',
        'flatIndexMaps',
        'flatObjectMetadataMaps',
      ].sort(),
    );
  });

  it('invalidates the field metadata map when a unique index is created (isUnique derives from index rows)', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'create',
        metadataName: 'index',
      }),
    ]);

    expect(result).toContain('flatFieldMetadataMaps');
    expect(result).toContain('flatObjectMetadataMaps');
    expect(result).toContain('flatIndexMaps');
  });

  it('invalidates the cascade-exposed child maps when a view is deleted', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'delete',
        metadataName: 'view',
        universalIdentifier: 'view-1',
      }),
    ]);

    expect(result).toContain('flatViewMaps');
    expect(result).toContain('flatViewFieldMaps');
    expect(result).toContain('flatViewFieldGroupMaps');
    expect(result).toContain('flatViewSortMaps');
    expect(result).toContain('flatViewFilterMaps');
  });

  it.each([
    'fieldMetadata',
    'objectMetadata',
    'pageLayout',
    'pageLayoutFilter',
    'pageLayoutTab',
    'pageLayoutWidget',
  ] as const)(
    'invalidates filter bindings when %s is deleted',
    (metadataName) => {
      const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
        buildAction({
          type: 'delete',
          metadataName,
          universalIdentifier: 'deleted-entity',
        }),
      ]);

      expect(result).toContain('flatPageLayoutFilterBindingMaps');
    },
  );

  it('deduplicates keys across several actions', () => {
    const result = getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
      buildAction({
        type: 'update',
        metadataName: 'viewField',
        universalIdentifier: 'view-field-1',
        update: { position: 1 },
      }),
      buildAction({
        type: 'update',
        metadataName: 'viewField',
        universalIdentifier: 'view-field-2',
        update: { position: 2 },
      }),
    ]);

    expect(result).toEqual(['flatViewFieldMaps']);
  });

  it('invalidates the field map when deleting a role cascades its row-level permission predicates', () => {
    expect(
      getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
        buildAction({ type: 'delete', metadataName: 'role' }),
      ]),
    ).toContain('flatFieldMetadataMaps');
    expect(
      getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
        buildAction({
          type: 'update',
          metadataName: 'role',
          universalIdentifier: 'role-1',
          update: { label: 'Sales' },
        }),
      ]),
    ).not.toContain('flatFieldMetadataMaps');
  });

  it.each(['create', 'delete'] as const)(
    'invalidates the layout filter IDs on a filter %s',
    (type) => {
      expect(
        getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
          buildAction({ type, metadataName: 'pageLayoutFilter' }),
        ]),
      ).toEqual(
        expect.arrayContaining([
          'flatPageLayoutMaps',
          'flatPageLayoutFilterMaps',
        ]),
      );
    },
  );

  it('invalidates the filter map when its page layout is deleted', () => {
    expect(
      getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
        buildAction({ type: 'delete', metadataName: 'pageLayout' }),
      ]),
    ).toContain('flatPageLayoutFilterMaps');
  });

  it('invalidates the MCP server map when deleting a connection provider unlinks its servers', () => {
    expect(
      getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
        buildAction({ type: 'delete', metadataName: 'connectionProvider' }),
      ]),
    ).toContain('flatMcpServerMaps');
  });

  it.each(['fieldMetadata', 'objectMetadata'] as const)(
    'invalidates the filter and page layout maps when a %s delete cascades a select filter',
    (metadataName) => {
      expect(
        getFlatEntityMapsKeysToInvalidateForWorkspaceMigration([
          buildAction({ type: 'delete', metadataName }),
        ]),
      ).toEqual(
        expect.arrayContaining([
          'flatPageLayoutFilterMaps',
          'flatPageLayoutMaps',
          'flatPageLayoutFilterBindingMaps',
        ]),
      );
    },
  );
});
