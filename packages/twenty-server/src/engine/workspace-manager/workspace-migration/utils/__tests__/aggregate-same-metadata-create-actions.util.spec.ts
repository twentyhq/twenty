import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateSameMetadataCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-same-metadata-create-actions.util';
import { buildUniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-view-field.test-util';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

const buildCreateViewFieldAction = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}): AllUniversalWorkspaceMigrationAction<'create', 'viewField'> => ({
  type: 'create',
  metadataName: 'viewField',
  flatEntities: [buildUniversalFlatViewField({ universalIdentifier })],
});

describe('aggregateSameMetadataCreateActions', () => {
  it('should merge the creates of an aggregated metadata into one action', () => {
    const orchestratorActionsReport: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      viewField: {
        create: [
          buildCreateViewFieldAction({ universalIdentifier: 'a' }),
          buildCreateViewFieldAction({ universalIdentifier: 'b' }),
          buildCreateViewFieldAction({ universalIdentifier: 'c' }),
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
      },
    ]);
  });
});
