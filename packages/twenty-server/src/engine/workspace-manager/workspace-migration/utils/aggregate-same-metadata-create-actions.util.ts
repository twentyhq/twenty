import { type AllMetadataName } from 'twenty-shared/metadata';

import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

const foldCreateActionsOfMetadata = <TMetadataName extends AllMetadataName>({
  orchestratorActionsReport,
  metadataName,
}: {
  orchestratorActionsReport: OrchestratorActionsReport;
  metadataName: TMetadataName;
}) => {
  const metadataActionsRecord = orchestratorActionsReport[metadataName];
  const [firstCreateAction, ...additionalCreateActions] =
    metadataActionsRecord.create;

  if (additionalCreateActions.length === 0) {
    return;
  }

  orchestratorActionsReport[metadataName] = {
    ...metadataActionsRecord,
    create: [{ ...firstCreateAction, additionalCreateActions }],
  } as OrchestratorActionsReport[TMetadataName];
};

export const aggregateSameMetadataCreateActions = ({
  orchestratorActionsReport,
}: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport => {
  const aggregatedOrchestratorActionsReport = { ...orchestratorActionsReport };

  for (const metadataName of Object.keys(
    orchestratorActionsReport,
  ) as AllMetadataName[]) {
    foldCreateActionsOfMetadata({
      orchestratorActionsReport: aggregatedOrchestratorActionsReport,
      metadataName,
    });
  }

  return aggregatedOrchestratorActionsReport;
};
