import { buildUniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout.test-util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { groupCreateActionsIntoCreateManyActions } from 'src/engine/workspace-manager/workspace-migration/utils/group-create-actions-into-create-many-actions.util';
import {
  type UniversalCreatePageLayoutAction,
  type UniversalDeletePageLayoutAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout/types/workspace-migration-page-layout-action.type';
import { type UniversalCreatePageLayoutTabAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';

const buildCreatePageLayoutAction = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}): UniversalCreatePageLayoutAction => ({
  type: 'create',
  metadataName: 'pageLayout',
  flatEntity: buildUniversalFlatPageLayout({ universalIdentifier }),
});

const buildDeletePageLayoutAction = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}): UniversalDeletePageLayoutAction => ({
  type: 'delete',
  metadataName: 'pageLayout',
  universalIdentifier,
  flatEntity: {
    ...buildUniversalFlatPageLayout({ universalIdentifier }),
    ...getUniversalFlatEntityEmptyForeignKeyAggregators({
      metadataName: 'pageLayout',
    }),
  },
});

const buildCreatePageLayoutTabAction = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}): UniversalCreatePageLayoutTabAction => ({
  type: 'create',
  metadataName: 'pageLayoutTab',
  flatEntity: buildUniversalFlatPageLayoutTab({
    universalIdentifier,
    pageLayoutUniversalIdentifier: 'layout-1',
  }),
});

describe('groupCreateActionsIntoCreateManyActions', () => {
  it('should group consecutive batchable creates of one metadata name and keep the action order', () => {
    const firstLayout = buildCreatePageLayoutAction({
      universalIdentifier: 'layout-1',
    });
    const secondLayout = buildCreatePageLayoutAction({
      universalIdentifier: 'layout-2',
    });
    const firstTab = buildCreatePageLayoutTabAction({
      universalIdentifier: 'tab-1',
    });
    const secondTab = buildCreatePageLayoutTabAction({
      universalIdentifier: 'tab-2',
    });
    const thirdLayout = buildCreatePageLayoutAction({
      universalIdentifier: 'layout-3',
    });

    const groupedActions = groupCreateActionsIntoCreateManyActions({
      actions: [firstLayout, secondLayout, firstTab, secondTab, thirdLayout],
      isBatchableCreateAction: () => true,
    });

    expect(groupedActions).toEqual([
      {
        type: 'createMany',
        metadataName: 'pageLayout',
        actions: [firstLayout, secondLayout],
      },
      {
        type: 'createMany',
        metadataName: 'pageLayoutTab',
        actions: [firstTab, secondTab],
      },
      thirdLayout,
    ]);
  });

  it('should leave non batchable creates and other action types as they are', () => {
    const firstLayout = buildCreatePageLayoutAction({
      universalIdentifier: 'layout-1',
    });
    const secondLayout = buildCreatePageLayoutAction({
      universalIdentifier: 'layout-2',
    });
    const firstDeletedLayout = buildDeletePageLayoutAction({
      universalIdentifier: 'layout-3',
    });
    const secondDeletedLayout = buildDeletePageLayoutAction({
      universalIdentifier: 'layout-4',
    });
    const firstTab = buildCreatePageLayoutTabAction({
      universalIdentifier: 'tab-1',
    });
    const thirdDeletedLayout = buildDeletePageLayoutAction({
      universalIdentifier: 'layout-5',
    });
    const secondTab = buildCreatePageLayoutTabAction({
      universalIdentifier: 'tab-2',
    });
    const actions = [
      firstLayout,
      secondLayout,
      firstDeletedLayout,
      secondDeletedLayout,
      firstTab,
      thirdDeletedLayout,
      secondTab,
    ];

    const groupedActions = groupCreateActionsIntoCreateManyActions({
      actions,
      isBatchableCreateAction: (action) =>
        action.metadataName === 'pageLayoutTab',
    });

    expect(groupedActions).toEqual(actions);
  });
});
