import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { ViewSortDirection } from 'twenty-shared/types';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { buildUniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout.test-util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { computeOrderedMigrationActions } from 'src/engine/workspace-manager/workspace-migration/utils/compute-ordered-migration-actions.util';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

describe('computeOrderedMigrationActions', () => {
  it('should remove a replaced view sort before creating its replacement', () => {
    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();
    const oldSortDeleteAction: AllUniversalWorkspaceMigrationAction<
      'delete',
      'viewSort'
    > = {
      type: 'delete',
      metadataName: 'viewSort',
      universalIdentifier: 'old-sort',
      flatEntity: {
        universalIdentifier: 'old-sort',
      } as MetadataUniversalFlatEntity<'viewSort'>,
    };
    const replacementSortCreateAction: AllUniversalWorkspaceMigrationAction<
      'create',
      'viewSort'
    > = {
      type: 'create',
      metadataName: 'viewSort',
      flatEntities: [
        {
          universalIdentifier: 'replacement-sort',
          viewUniversalIdentifier: 'view',
          fieldMetadataUniversalIdentifier: 'field',
          applicationUniversalIdentifier: 'application',
          direction: ViewSortDirection.ASC,
          relationTargetFieldMetadataUniversalIdentifier: null,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
          isActive: true,
          universalOverrides: null,
        },
      ],
    };

    orchestratorActionsReport.viewSort.delete.push(oldSortDeleteAction);
    orchestratorActionsReport.viewSort.create.push(replacementSortCreateAction);

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    );

    expect(orderedActions.indexOf(oldSortDeleteAction)).toBeLessThan(
      orderedActions.indexOf(replacementSortCreateAction),
    );
  });

  it('should run pageLayout updates after pageLayoutTab creates so defaultTabToFocusOnMobileAndSidePanel can reference a tab created in the same migration', () => {
    const pageLayoutUpdateAction: AllUniversalWorkspaceMigrationAction<
      'update',
      'pageLayout'
    > = {
      type: 'update',
      metadataName: 'pageLayout',
      universalIdentifier: 'layout',
      update: {
        defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier: 'tab',
      },
    };
    const pageLayoutTabCreateAction: AllUniversalWorkspaceMigrationAction<
      'create',
      'pageLayoutTab'
    > = {
      type: 'create',
      metadataName: 'pageLayoutTab',
      flatEntities: [
        buildUniversalFlatPageLayoutTab({
          universalIdentifier: 'tab',
          pageLayoutUniversalIdentifier: 'layout',
        }),
      ],
    };

    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();

    orchestratorActionsReport.pageLayout.update.push(pageLayoutUpdateAction);
    orchestratorActionsReport.pageLayoutTab.create.push(
      pageLayoutTabCreateAction,
    );

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    );

    expect(orderedActions.indexOf(pageLayoutTabCreateAction)).toBeLessThan(
      orderedActions.indexOf(pageLayoutUpdateAction),
    );
  });

  // settingsMenuItem.frontComponentId is ON DELETE CASCADE, so a sync that repoints
  // an item onto a new component while dropping the old one loses the row unless the
  // update lands first — the update would then match nothing and still report success.
  it('should repoint settings menu items and delete removed ones around the front component delete', () => {
    const oldFrontComponentDeleteAction: AllUniversalWorkspaceMigrationAction<
      'delete',
      'frontComponent'
    > = {
      type: 'delete',
      metadataName: 'frontComponent',
      universalIdentifier: 'component-a',
      flatEntity: {
        universalIdentifier: 'component-a',
      } as MetadataUniversalFlatEntity<'frontComponent'>,
    };
    const newFrontComponentCreateAction: AllUniversalWorkspaceMigrationAction<
      'create',
      'frontComponent'
    > = {
      type: 'create',
      metadataName: 'frontComponent',
      flatEntities: [
        {
          universalIdentifier: 'component-b',
          applicationUniversalIdentifier: 'application',
          name: 'Component',
          description: null,
          sourceComponentPath: 'component.tsx',
          builtComponentPath: 'component.js',
          componentName: 'Component',
          builtComponentChecksum: 'checksum',
          isHeadless: false,
          usesSdkClient: false,
          universalWidgetAvailability: [],
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    };
    const retainedItemUpdateAction: AllUniversalWorkspaceMigrationAction<
      'update',
      'settingsMenuItem'
    > = {
      type: 'update',
      metadataName: 'settingsMenuItem',
      universalIdentifier: 'item-kept',
      update: { frontComponentUniversalIdentifier: 'component-b' },
    };
    const droppedItemDeleteAction: AllUniversalWorkspaceMigrationAction<
      'delete',
      'settingsMenuItem'
    > = {
      type: 'delete',
      metadataName: 'settingsMenuItem',
      universalIdentifier: 'item-dropped',
      flatEntity: {
        universalIdentifier: 'item-dropped',
      } as MetadataUniversalFlatEntity<'settingsMenuItem'>,
    };

    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();

    orchestratorActionsReport.frontComponent.delete.push(
      oldFrontComponentDeleteAction,
    );
    orchestratorActionsReport.frontComponent.create.push(
      newFrontComponentCreateAction,
    );
    orchestratorActionsReport.settingsMenuItem.update.push(
      retainedItemUpdateAction,
    );
    orchestratorActionsReport.settingsMenuItem.delete.push(
      droppedItemDeleteAction,
    );

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    );

    const frontComponentDeleteIndex = orderedActions.indexOf(
      oldFrontComponentDeleteAction,
    );

    expect(orderedActions.indexOf(newFrontComponentCreateAction)).toBeLessThan(
      orderedActions.indexOf(retainedItemUpdateAction),
    );
    expect(orderedActions.indexOf(retainedItemUpdateAction)).toBeLessThan(
      frontComponentDeleteIndex,
    );
    expect(orderedActions.indexOf(droppedItemDeleteAction)).toBeLessThan(
      frontComponentDeleteIndex,
    );
  });

  it('should archive the active workflow version before creating the one that replaces it', () => {
    const archiveAction: AllUniversalWorkspaceMigrationAction<
      'update',
      'workflowVersion'
    > = {
      type: 'update',
      metadataName: 'workflowVersion',
      universalIdentifier: 'published-version',
      update: { status: WorkflowVersionStatus.ARCHIVED },
    };
    const publishAction: AllUniversalWorkspaceMigrationAction<
      'create',
      'workflowVersion'
    > = {
      type: 'create',
      metadataName: 'workflowVersion',
      flatEntities: [
        {
          universalIdentifier: 'new-version',
          applicationUniversalIdentifier: 'application',
          status: WorkflowVersionStatus.ACTIVE,
          isSystemSideEffect: false,
          triggers: null,
          steps: null,
          workflowId: null,
          coreWorkflowUniversalIdentifier: null,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    };
    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();

    orchestratorActionsReport.workflowVersion.create.push(publishAction);
    orchestratorActionsReport.workflowVersion.update.push(archiveAction);

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    );

    expect(orderedActions.indexOf(archiveAction)).toBeLessThan(
      orderedActions.indexOf(publishAction),
    );
  });

  it('should run pageLayout creates before pageLayoutTab creates', () => {
    const pageLayoutCreateAction: AllUniversalWorkspaceMigrationAction<
      'create',
      'pageLayout'
    > = {
      type: 'create',
      metadataName: 'pageLayout',
      flatEntities: [
        buildUniversalFlatPageLayout({
          universalIdentifier: 'layout',
        }),
      ],
    };
    const pageLayoutTabCreateAction: AllUniversalWorkspaceMigrationAction<
      'create',
      'pageLayoutTab'
    > = {
      type: 'create',
      metadataName: 'pageLayoutTab',
      flatEntities: [
        buildUniversalFlatPageLayoutTab({
          universalIdentifier: 'tab',
          pageLayoutUniversalIdentifier: 'layout',
        }),
      ],
    };

    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();

    orchestratorActionsReport.pageLayout.create.push(pageLayoutCreateAction);
    orchestratorActionsReport.pageLayoutTab.create.push(
      pageLayoutTabCreateAction,
    );

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    );

    expect(orderedActions.indexOf(pageLayoutCreateAction)).toBeLessThan(
      orderedActions.indexOf(pageLayoutTabCreateAction),
    );
  });

  // A child repointed onto another parent is lost to ON DELETE CASCADE when its
  // old parent is deleted first: the update then matches nothing and still
  // reports success. Non-deferrable FKs also need their target created first.
  it.each<{
    title: string;
    earlier: [AllMetadataName, WorkspaceMigrationActionType];
    later: [AllMetadataName, WorkspaceMigrationActionType];
  }>([
    {
      title: 'viewFilterGroup creates before viewFilter updates',
      earlier: ['viewFilterGroup', 'create'],
      later: ['viewFilter', 'update'],
    },
    {
      title: 'viewFilter updates before viewFilterGroup deletes',
      earlier: ['viewFilter', 'update'],
      later: ['viewFilterGroup', 'delete'],
    },
    {
      title: 'viewFilterGroup updates before viewFilterGroup deletes',
      earlier: ['viewFilterGroup', 'update'],
      later: ['viewFilterGroup', 'delete'],
    },
    {
      title: 'pageLayout creates before commandMenuItem creates',
      earlier: ['pageLayout', 'create'],
      later: ['commandMenuItem', 'create'],
    },
    {
      title: 'commandMenuItem updates before pageLayout deletes',
      earlier: ['commandMenuItem', 'update'],
      later: ['pageLayout', 'delete'],
    },
    {
      title: 'pageLayoutFilter creates before pageLayoutFilterBinding creates',
      earlier: ['pageLayoutFilter', 'create'],
      later: ['pageLayoutFilterBinding', 'create'],
    },
    {
      title: 'pageLayoutWidget creates before pageLayoutFilterBinding creates',
      earlier: ['pageLayoutWidget', 'create'],
      later: ['pageLayoutFilterBinding', 'create'],
    },
    {
      title: 'pageLayoutFilterBinding deletes before pageLayoutFilter deletes',
      earlier: ['pageLayoutFilterBinding', 'delete'],
      later: ['pageLayoutFilter', 'delete'],
    },
    {
      title: 'pageLayoutFilterBinding deletes before fieldMetadata deletes',
      earlier: ['pageLayoutFilterBinding', 'delete'],
      later: ['fieldMetadata', 'delete'],
    },
    {
      title: 'pageLayoutFilterBinding deletes before pageLayoutWidget deletes',
      earlier: ['pageLayoutFilterBinding', 'delete'],
      later: ['pageLayoutWidget', 'delete'],
    },
    {
      title: 'pageLayoutFilterBinding deletes before its replacement creates',
      earlier: ['pageLayoutFilterBinding', 'delete'],
      later: ['pageLayoutFilterBinding', 'create'],
    },
    {
      title: 'pageLayoutWidget updates before pageLayoutTab deletes',
      earlier: ['pageLayoutWidget', 'update'],
      later: ['pageLayoutTab', 'delete'],
    },
    {
      title: 'pageLayoutWidget updates before pageLayout deletes',
      earlier: ['pageLayoutWidget', 'update'],
      later: ['pageLayout', 'delete'],
    },
    {
      title: 'navigationMenuItem updates before navigationMenuItem deletes',
      earlier: ['navigationMenuItem', 'update'],
      later: ['navigationMenuItem', 'delete'],
    },
    {
      title:
        'rowLevelPermissionPredicateGroup creates before rowLevelPermissionPredicate updates',
      earlier: ['rowLevelPermissionPredicateGroup', 'create'],
      later: ['rowLevelPermissionPredicate', 'update'],
    },
    {
      title:
        'rowLevelPermissionPredicate updates before rowLevelPermissionPredicateGroup deletes',
      earlier: ['rowLevelPermissionPredicate', 'update'],
      later: ['rowLevelPermissionPredicateGroup', 'delete'],
    },
    {
      title:
        'rowLevelPermissionPredicateGroup updates before rowLevelPermissionPredicateGroup deletes',
      earlier: ['rowLevelPermissionPredicateGroup', 'update'],
      later: ['rowLevelPermissionPredicateGroup', 'delete'],
    },
  ])('should run $title', ({ earlier, later }) => {
    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();
    const [earlierAction, laterAction] = [earlier, later].map(
      ([metadataName, actionType]) => {
        const sentinel = { type: actionType, metadataName };

        (orchestratorActionsReport[metadataName][actionType] as object[]).push(
          sentinel,
        );

        return sentinel;
      },
    );

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    ) as object[];

    expect(orderedActions.indexOf(earlierAction)).toBeLessThan(
      orderedActions.indexOf(laterAction),
    );
  });

  // The ordered list is written by hand and OrchestratorActionsReport is a
  // mapped type, so reading fewer keys than it holds type-checks: a metadata
  // name left out here has its actions built, validated, then silently dropped
  // before the runner ever sees them.
  it('should emit the actions of every metadata name', () => {
    const orchestratorActionsReport = createEmptyOrchestratorActionsReport();
    const sentinelByKey = new Map<string, object>();

    for (const metadataName of Object.values(ALL_METADATA_NAME)) {
      for (const actionType of ['create', 'update', 'delete'] as const) {
        const sentinel = { type: actionType, metadataName };

        sentinelByKey.set(`${metadataName}.${actionType}`, sentinel);
        (orchestratorActionsReport[metadataName][actionType] as object[]).push(
          sentinel,
        );
      }
    }

    const orderedActions = computeOrderedMigrationActions(
      orchestratorActionsReport,
    );

    const droppedKeys = [...sentinelByKey.entries()]
      .filter(([, sentinel]) => !orderedActions.includes(sentinel as never))
      .map(([key]) => key);

    expect(droppedKeys).toEqual([]);
  });
});
