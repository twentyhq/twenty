import { isUndefined } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isPlainObject } from 'twenty-shared/utils';

import { type MetadataUniversalWorkspaceMigrationAction } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

const mergeCreateActions = <TMetadataName extends AllMetadataName>(
  createActions: MetadataUniversalWorkspaceMigrationAction<
    TMetadataName,
    'create'
  >[],
): MetadataUniversalWorkspaceMigrationAction<TMetadataName, 'create'> =>
  createActions.reduce((mergedCreateAction, createAction) => {
    const merged: Record<string, unknown> = { ...mergedCreateAction };

    for (const [key, value] of Object.entries(createAction)) {
      const mergedValue = merged[key];

      if (Array.isArray(mergedValue) && Array.isArray(value)) {
        merged[key] = [...mergedValue, ...value];
      } else if (isPlainObject(mergedValue) && isPlainObject(value)) {
        merged[key] = { ...mergedValue, ...value };
      } else if (isUndefined(mergedValue)) {
        merged[key] = value;
      }
    }

    return merged as MetadataUniversalWorkspaceMigrationAction<
      TMetadataName,
      'create'
    >;
  });

const aggregateCreateActionsOfMetadata = <
  TMetadataName extends AllMetadataName,
>({
  orchestratorActionsReport,
  metadataName,
}: {
  orchestratorActionsReport: OrchestratorActionsReport;
  metadataName: TMetadataName;
}) => {
  const metadataActionsRecord = orchestratorActionsReport[metadataName];

  if (metadataActionsRecord.create.length < 2) {
    return;
  }

  orchestratorActionsReport[metadataName] = {
    ...metadataActionsRecord,
    create: [mergeCreateActions(metadataActionsRecord.create)],
  } as OrchestratorActionsReport[TMetadataName];
};

export const aggregateSameMetadataCreateActions = ({
  orchestratorActionsReport,
}: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport => {
  const aggregatedOrchestratorActionsReport = { ...orchestratorActionsReport };

  for (const metadataName of Object.keys(
    orchestratorActionsReport,
  ) as AllMetadataName[]) {
    aggregateCreateActionsOfMetadata({
      orchestratorActionsReport: aggregatedOrchestratorActionsReport,
      metadataName,
    });
  }

  return aggregatedOrchestratorActionsReport;
};
