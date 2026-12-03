import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { buildUniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout.test-util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { enrichCreateWorkspaceMigrationActionsWithIds } from 'src/engine/workspace-manager/workspace-migration/services/utils/enrich-create-workspace-migration-action-with-ids.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';
import { type UniversalCreatePageLayoutAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout/types/workspace-migration-page-layout-action.type';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import { buildPreallocatedIdByUniversalIdentifierFromActions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/build-preallocated-id-by-universal-identifier-from-actions.util';

const buildCreatePageLayoutAction = ({
  pageLayoutUniversalIdentifier,
  defaultTabUniversalIdentifier,
}: {
  pageLayoutUniversalIdentifier: string;
  defaultTabUniversalIdentifier?: string;
}): UniversalCreatePageLayoutAction => ({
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
}): UniversalCreatePageLayoutTabAction => ({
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
    | UniversalCreatePageLayoutAction
    | UniversalCreatePageLayoutTabAction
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
        UniversalCreatePageLayoutAction,
        UniversalCreatePageLayoutTabAction,
      ];

    expect(enrichedPageLayoutAction.idByUniversalIdentifier?.layout).toEqual(
      expect.any(String),
    );
    expect(enrichedPageLayoutTabAction.idByUniversalIdentifier?.tab).toEqual(
      expect.any(String),
    );
    expect(
      preallocatedIdByUniversalIdentifierByMetadataName.pageLayout?.layout,
    ).toBe(enrichedPageLayoutAction.idByUniversalIdentifier?.layout);
    expect(
      preallocatedIdByUniversalIdentifierByMetadataName.pageLayoutTab?.tab,
    ).toBe(enrichedPageLayoutTabAction.idByUniversalIdentifier?.tab);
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
        UniversalCreatePageLayoutAction,
        UniversalCreatePageLayoutTabAction,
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

    expect(defaultTabToFocusOnMobileAndSidePanelId).toEqual(expect.any(String));
    expect(defaultTabToFocusOnMobileAndSidePanelId).toBe(
      enrichedPageLayoutTabAction.idByUniversalIdentifier?.tab,
    );
  });
});
