import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { buildUniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout.test-util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import { buildPreallocatedIdByUniversalIdentifierFromActions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/build-preallocated-id-by-universal-identifier-from-actions.util';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

const buildCreatePageLayoutAction = ({
  pageLayoutUniversalIdentifier,
  defaultTabUniversalIdentifier,
}: {
  pageLayoutUniversalIdentifier: string;
  defaultTabUniversalIdentifier?: string;
}): AllUniversalWorkspaceMigrationAction<'create', 'pageLayout'> => ({
  type: 'create',
  metadataName: 'pageLayout',
  flatEntities: [
    buildUniversalFlatPageLayout({
      universalIdentifier: pageLayoutUniversalIdentifier,
      defaultTabUniversalIdentifier,
    }),
  ],
});

const buildCreatePageLayoutTabAction = ({
  tabUniversalIdentifier,
  pageLayoutUniversalIdentifier,
}: {
  tabUniversalIdentifier: string;
  pageLayoutUniversalIdentifier: string;
}): AllUniversalWorkspaceMigrationAction<'create', 'pageLayoutTab'> => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntities: [
    buildUniversalFlatPageLayoutTab({
      universalIdentifier: tabUniversalIdentifier,
      pageLayoutUniversalIdentifier,
    }),
  ],
});

const buildWorkspaceMigration = (
  actions: (
    | AllUniversalWorkspaceMigrationAction<'create', 'pageLayout'>
    | AllUniversalWorkspaceMigrationAction<'create', 'pageLayoutTab'>
  )[],
): WorkspaceMigration => ({
  applicationUniversalIdentifier: 'app',
  actions,
});

const EMPTY_FLAT_PAGE_LAYOUT_TAB_MAPS: AllFlatEntityMaps['flatPageLayoutTabMaps'] =
  createEmptyFlatEntityMaps();

describe('buildPreallocatedIdByUniversalIdentifierFromActions', () => {
  it('should preallocate the id of every enriched create action', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreatePageLayoutAction({
          pageLayoutUniversalIdentifier: 'layout',
        }),
        buildCreatePageLayoutTabAction({
          tabUniversalIdentifier: 'tab',
          pageLayoutUniversalIdentifier: 'layout',
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const preallocatedIdByUniversalIdentifierByMetadataName =
      buildPreallocatedIdByUniversalIdentifierFromActions(
        workspaceMigration.actions,
      );

    const [enrichedPageLayoutAction, enrichedPageLayoutTabAction] =
      workspaceMigration.actions as [
        AllUniversalWorkspaceMigrationAction<'create', 'pageLayout'>,
        AllUniversalWorkspaceMigrationAction<'create', 'pageLayoutTab'>,
      ];

    expect(
      preallocatedIdByUniversalIdentifierByMetadataName.pageLayout?.layout,
    ).toBe(
      enrichedPageLayoutAction.createdEntityIdByUniversalIdentifier?.layout,
    );
    expect(
      preallocatedIdByUniversalIdentifierByMetadataName.pageLayoutTab?.tab,
    ).toBe(
      enrichedPageLayoutTabAction.createdEntityIdByUniversalIdentifier?.tab,
    );
  });

  it('should let a pageLayout create resolve its default tab to the id of a tab created in the same migration', () => {
    const workspaceMigration = enrichCreateWorkspaceMigrationActionsWithIds({
      workspaceMigration: buildWorkspaceMigration([
        buildCreatePageLayoutAction({
          pageLayoutUniversalIdentifier: 'layout',
          defaultTabUniversalIdentifier: 'tab',
        }),
        buildCreatePageLayoutTabAction({
          tabUniversalIdentifier: 'tab',
          pageLayoutUniversalIdentifier: 'layout',
        }),
      ]),
      idByUniversalIdentifierByMetadataName: {},
    });

    const [enrichedPageLayoutAction, enrichedPageLayoutTabAction] =
      workspaceMigration.actions as [
        AllUniversalWorkspaceMigrationAction<'create', 'pageLayout'>,
        AllUniversalWorkspaceMigrationAction<'create', 'pageLayoutTab'>,
      ];

    const { defaultTabToFocusOnMobileAndSidePanelId } =
      resolveUniversalRelationIdentifiersToIds<
        'pageLayout',
        'defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier'
      >({
        flatEntityMaps: {
          flatPageLayoutTabMaps: EMPTY_FLAT_PAGE_LAYOUT_TAB_MAPS,
        },
        metadataName: 'pageLayout',
        universalForeignKeyValues: {
          defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier:
            enrichedPageLayoutAction.flatEntities[0]
              .defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier,
        },
        preallocatedIdByUniversalIdentifierByMetadataName:
          buildPreallocatedIdByUniversalIdentifierFromActions(
            workspaceMigration.actions,
          ),
      });

    expect(defaultTabToFocusOnMobileAndSidePanelId).toBe(
      enrichedPageLayoutTabAction.createdEntityIdByUniversalIdentifier?.tab,
    );
  });
});
