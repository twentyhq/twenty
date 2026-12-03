import { isDefined } from 'twenty-shared/utils';

import {
  BATCHABLE_CREATE_METADATA_NAMES,
  type BatchableCreateMetadataName,
} from 'src/engine/workspace-manager/workspace-migration/constant/batchable-create-metadata-names.constant';
import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type BaseUniversalCreateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-create-workspace-migration-action.type';

type BatchableUniversalCreateAction =
  BaseUniversalCreateWorkspaceMigrationAction<BatchableCreateMetadataName>;

const foldCreateActionsIntoFirstCreateAction = (
  createActions: BatchableUniversalCreateAction[],
): BatchableUniversalCreateAction[] => {
  const [firstCreateAction, ...otherCreateActions] = createActions;

  if (!isDefined(firstCreateAction) || otherCreateActions.length === 0) {
    return createActions;
  }

  const additionalIdByUniversalIdentifier = {
    ...firstCreateAction.additionalIdByUniversalIdentifier,
  };

  for (const createAction of otherCreateActions) {
    if (isDefined(createAction.id)) {
      additionalIdByUniversalIdentifier[
        createAction.flatEntity.universalIdentifier
      ] = createAction.id;
    }
  }

  return [
    {
      ...firstCreateAction,
      additionalUniversalFlatEntities: [
        ...(firstCreateAction.additionalUniversalFlatEntities ?? []),
        ...otherCreateActions.map((createAction) => createAction.flatEntity),
      ],
      ...(Object.keys(additionalIdByUniversalIdentifier).length > 0 && {
        additionalIdByUniversalIdentifier,
      }),
    },
  ];
};

const foldMetadataCreateActions = <
  TMetadataName extends BatchableCreateMetadataName,
>({
  orchestratorActionsReport,
  metadataName,
}: {
  orchestratorActionsReport: OrchestratorActionsReport;
  metadataName: TMetadataName;
}) => {
  const metadataActionsRecord = orchestratorActionsReport[metadataName];

  orchestratorActionsReport[metadataName] = {
    ...metadataActionsRecord,
    create: foldCreateActionsIntoFirstCreateAction(
      metadataActionsRecord.create as BatchableUniversalCreateAction[],
    ),
  } as OrchestratorActionsReport[TMetadataName];
};

export const aggregateBatchableCreateActions = ({
  orchestratorActionsReport,
  isInsertBatchingEnabled,
}: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport => {
  if (isInsertBatchingEnabled !== true) {
    return orchestratorActionsReport;
  }

  const aggregatedOrchestratorActionsReport = { ...orchestratorActionsReport };

  for (const metadataName of BATCHABLE_CREATE_METADATA_NAMES) {
    foldMetadataCreateActions({
      orchestratorActionsReport: aggregatedOrchestratorActionsReport,
      metadataName,
    });
  }

  return aggregatedOrchestratorActionsReport;
};
