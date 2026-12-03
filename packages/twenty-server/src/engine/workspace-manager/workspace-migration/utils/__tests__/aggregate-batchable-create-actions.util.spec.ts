import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateBatchableCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-batchable-create-actions.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreateNavigationMenuItemAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/navigation-menu-item/types/workspace-migration-navigation-menu-item-action.type';
import { type UniversalCreateViewAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view/types/workspace-migration-view-action.type';

const buildCreateViewAction = ({
  universalIdentifier,
  id,
}: {
  universalIdentifier: string;
  id?: string;
}): UniversalCreateViewAction => ({
  type: 'create',
  metadataName: 'view',
  flatEntity: {
    universalIdentifier,
  } as UniversalCreateViewAction['flatEntity'],
  id,
});

const buildCreateNavigationMenuItemAction = ({
  universalIdentifier,
  parentUniversalIdentifier,
  id,
}: {
  universalIdentifier: string;
  parentUniversalIdentifier?: string;
  id?: string;
}): UniversalCreateNavigationMenuItemAction => ({
  type: 'create',
  metadataName: 'navigationMenuItem',
  flatEntity: {
    universalIdentifier,
    parentUniversalIdentifier,
  } as UniversalCreateNavigationMenuItemAction['flatEntity'],
  id,
});

describe('aggregateBatchableCreateActions', () => {
  it('should leave the report untouched when insert batching is disabled', () => {
    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      view: {
        create: [
          buildCreateViewAction({ universalIdentifier: 'view-1', id: 'id-1' }),
          buildCreateViewAction({ universalIdentifier: 'view-2', id: 'id-2' }),
        ],
        update: [],
        delete: [],
      },
    };

    expect(
      aggregateBatchableCreateActions({
        orchestratorActionsReport: input,
        isInsertBatchingEnabled: false,
      }),
    ).toBe(input);
  });

  it('should fold every create of a batchable metadata into its first create action', () => {
    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      view: {
        create: [
          buildCreateViewAction({ universalIdentifier: 'view-1', id: 'id-1' }),
          buildCreateViewAction({ universalIdentifier: 'view-2', id: 'id-2' }),
          buildCreateViewAction({ universalIdentifier: 'view-3' }),
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateBatchableCreateActions({
      orchestratorActionsReport: input,
      isInsertBatchingEnabled: true,
    });

    expect(result.view.create).toEqual([
      {
        type: 'create',
        metadataName: 'view',
        flatEntity: { universalIdentifier: 'view-1' },
        id: 'id-1',
        additionalUniversalFlatEntities: [
          { universalIdentifier: 'view-2' },
          { universalIdentifier: 'view-3' },
        ],
        additionalIdByUniversalIdentifier: { 'view-2': 'id-2' },
      },
    ]);
  });

  it('should keep folded entities in builder order so parents precede their children', () => {
    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      navigationMenuItem: {
        create: [
          buildCreateNavigationMenuItemAction({
            universalIdentifier: 'folder',
          }),
          buildCreateNavigationMenuItemAction({
            universalIdentifier: 'child-1',
            parentUniversalIdentifier: 'folder',
          }),
          buildCreateNavigationMenuItemAction({
            universalIdentifier: 'child-2',
            parentUniversalIdentifier: 'folder',
          }),
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateBatchableCreateActions({
      orchestratorActionsReport: input,
      isInsertBatchingEnabled: true,
    });

    expect(result.navigationMenuItem.create).toHaveLength(1);
    expect(result.navigationMenuItem.create[0]).toMatchObject({
      flatEntity: { universalIdentifier: 'folder' },
      additionalUniversalFlatEntities: [
        { universalIdentifier: 'child-1', parentUniversalIdentifier: 'folder' },
        { universalIdentifier: 'child-2', parentUniversalIdentifier: 'folder' },
      ],
    });
    expect(
      result.navigationMenuItem.create[0].additionalIdByUniversalIdentifier,
    ).toBeUndefined();
  });

  it('should keep a single create action as is', () => {
    const createViewAction = buildCreateViewAction({
      universalIdentifier: 'view-1',
      id: 'id-1',
    });

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      view: { create: [createViewAction], update: [], delete: [] },
    };

    const result = aggregateBatchableCreateActions({
      orchestratorActionsReport: input,
      isInsertBatchingEnabled: true,
    });

    expect(result.view.create).toEqual([createViewAction]);
  });

  it('should not fold creates of metadata outside the batchable list', () => {
    const createFieldActions: UniversalCreateFieldAction[] = [
      'field-1',
      'field-2',
    ].map((universalIdentifier) => ({
      type: 'create',
      metadataName: 'fieldMetadata',
      flatEntity: getFlatFieldMetadataMock({
        universalIdentifier,
        objectMetadataId: 'object-metadata-id',
        objectMetadataUniversalIdentifier: 'object',
        type: FieldMetadataType.TEXT,
        name: universalIdentifier,
      }),
    }));

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: { create: createFieldActions, update: [], delete: [] },
    };

    const result = aggregateBatchableCreateActions({
      orchestratorActionsReport: input,
      isInsertBatchingEnabled: true,
    });

    expect(result.fieldMetadata.create).toEqual(createFieldActions);
  });
});
