import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { aggregateBatchableCreateActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-batchable-create-actions.util';
import { aggregateNonRelationFieldsIntoObjectActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-non-relation-fields-into-object-actions.util';
import { aggregateOrchestratorActionsReportDeprioritizeSearchVectorUpdateFieldActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-orchestrator-actions-report-deprioritize-search-vector-update-field-actions.util';
import { aggregateOrchestratorActionsReportDeprioritizeTsVectorCreateFieldActions } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-orchestrator-actions-report-deprioritize-ts-vector-create-field-actions.util';
import { aggregateRelationFieldPairs } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-relation-field-pairs.util';

export const aggregateOrchestratorActionsReport = ({
  orchestratorActionsReport,
  flatFieldMetadataMaps,
  searchVectorUniversalIdentifiersToRebuild,
  isInsertBatchingEnabled,
}: AggregateOrchestratorActionsReportArgs) => {
  const aggregatedOrchestratorActionsReport = [
    aggregateNonRelationFieldsIntoObjectActions,
    aggregateRelationFieldPairs,
    aggregateOrchestratorActionsReportDeprioritizeTsVectorCreateFieldActions,
    aggregateOrchestratorActionsReportDeprioritizeSearchVectorUpdateFieldActions,
    aggregateBatchableCreateActions,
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
