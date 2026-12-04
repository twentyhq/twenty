import { isDefined } from 'twenty-shared/utils';

import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateSameMetadataCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-same-metadata-create-actions.util';
import { buildUniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-view-field.test-util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type UniversalCreateViewFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field/types/workspace-migration-view-field-action.type';

const buildCreateViewFieldAction = ({
  universalIdentifier,
  id,
}: {
  universalIdentifier: string;
  id?: string;
}): UniversalCreateViewFieldAction => ({
  type: 'create',
  metadataName: 'viewField',
  flatEntities: [buildUniversalFlatViewField({ universalIdentifier })],
  ...(isDefined(id) && {
    createdEntityIdByUniversalIdentifier: { [universalIdentifier]: id },
  }),
});

describe('aggregateSameMetadataCreateActions', () => {
  it('should merge the creates of an aggregated metadata into one action', () => {
    const orchestratorActionsReport: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      viewField: {
        create: [
          buildCreateViewFieldAction({ universalIdentifier: 'a', id: 'id-a' }),
          buildCreateViewFieldAction({ universalIdentifier: 'b' }),
          buildCreateViewFieldAction({ universalIdentifier: 'c', id: 'id-c' }),
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateSameMetadataCreateActions({
      orchestratorActionsReport,
    });

    expect(result.viewField.create).toEqual([
      {
        type: 'create',
        metadataName: 'viewField',
        flatEntities: ['a', 'b', 'c'].map((universalIdentifier) =>
          buildUniversalFlatViewField({ universalIdentifier }),
        ),
        createdEntityIdByUniversalIdentifier: { a: 'id-a', c: 'id-c' },
      },
    ]);
  });

  it('should leave the creates of other metadata as separate actions', () => {
    const createPageLayoutTabActions = ['tab-a', 'tab-b'].map(
      (universalIdentifier) => ({
        type: 'create' as const,
        metadataName: 'pageLayoutTab' as const,
        flatEntities: [
          buildUniversalFlatPageLayoutTab({
            universalIdentifier,
            pageLayoutUniversalIdentifier: 'layout',
          }),
        ],
      }),
    );

    const result = aggregateSameMetadataCreateActions({
      orchestratorActionsReport: {
        ...createEmptyOrchestratorActionsReport(),
        pageLayoutTab: {
          create: createPageLayoutTabActions,
          update: [],
          delete: [],
        },
      },
    });

    expect(result.pageLayoutTab.create).toEqual(createPageLayoutTabActions);
  });
});
