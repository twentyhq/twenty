import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { aggregateNonRelationFieldsIntoObjectActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-non-relation-fields-into-object-actions.util';
import { aggregateOrchestratorActionsReportDeprioritizeSearchVectorUpdateFieldActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-orchestrator-actions-report-deprioritize-search-vector-update-field-actions.util';
import { aggregateOrchestratorActionsReportDeprioritizeTsVectorCreateFieldActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-orchestrator-actions-report-deprioritize-ts-vector-create-field-actions.util';
import { aggregateSameTypeCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-same-type-create-actions.util';

export const aggregateOrchestratorActionsReport = ({
  orchestratorActionsReport,
  flatFieldMetadataMaps,
  searchVectorUniversalIdentifiersToRebuild,
  isInsertBatchingEnabled,
}: AggregateOrchestratorActionsReportArgs) => {
  const aggregatedOrchestratorActionsReport = [
    aggregateNonRelationFieldsIntoObjectActions,
    aggregateOrchestratorActionsReportDeprioritizeTsVectorCreateFieldActions,
    aggregateOrchestratorActionsReportDeprioritizeSearchVectorUpdateFieldActions,
    aggregateSameTypeCreateActions,
  ].reduce(
    (currentOrchestratorActionsReport, aggregator) =>
      aggregator({
        orchestratorActionsReport: currentOrchestratorActionsReport,
        flatFieldMetadataMaps,
        searchVectorUniversalIdentifiersToRebuild,
        isInsertBatchingEnabled,
      }),
    orchestratorActionsReport,
  );

  return { aggregatedOrchestratorActionsReport };
};
