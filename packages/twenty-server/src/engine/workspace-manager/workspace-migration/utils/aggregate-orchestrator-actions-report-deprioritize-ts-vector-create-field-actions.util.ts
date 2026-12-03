import { FieldMetadataType } from 'twenty-shared/types';

import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

export const aggregateOrchestratorActionsReportDeprioritizeTsVectorCreateFieldActions =
  ({
    orchestratorActionsReport,
  }: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport => {
    const createFieldActions = orchestratorActionsReport.fieldMetadata.create;

    const isTsVectorCreateFieldAction = (
      createFieldAction: (typeof createFieldActions)[number],
    ) =>
      createFieldAction.flatEntities.every(
        ({ type }) => type === FieldMetadataType.TS_VECTOR,
      );

    const tsVectorCreateFieldActions = createFieldActions.filter(
      isTsVectorCreateFieldAction,
    );

    if (tsVectorCreateFieldActions.length === 0) {
      return orchestratorActionsReport;
    }

    const otherCreateFieldActions = createFieldActions.filter(
      (createFieldAction) => !isTsVectorCreateFieldAction(createFieldAction),
    );

    return {
      ...orchestratorActionsReport,
      fieldMetadata: {
        ...orchestratorActionsReport.fieldMetadata,
        create: [...otherCreateFieldActions, ...tsVectorCreateFieldActions],
      },
    };
  };
