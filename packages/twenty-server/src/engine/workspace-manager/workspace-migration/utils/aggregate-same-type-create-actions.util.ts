import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalWorkspaceMigrationAction } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';

const groupRelationFieldPairs = (
  createFieldActions: UniversalCreateFieldAction[],
): UniversalCreateFieldAction[][] => {
  const createFieldActionByUniversalIdentifier = new Map(
    createFieldActions.map((createFieldAction) => [
      createFieldAction.flatEntity.universalIdentifier,
      createFieldAction,
    ]),
  );
  const groupedUniversalIdentifiers = new Set<string>();
  const groups: UniversalCreateFieldAction[][] = [];

  for (const createFieldAction of createFieldActions) {
    const {
      universalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier,
    } = createFieldAction.flatEntity;

    if (groupedUniversalIdentifiers.has(universalIdentifier)) {
      continue;
    }

    groupedUniversalIdentifiers.add(universalIdentifier);

    const targetCreateFieldAction = isDefined(
      relationTargetFieldMetadataUniversalIdentifier,
    )
      ? createFieldActionByUniversalIdentifier.get(
          relationTargetFieldMetadataUniversalIdentifier,
        )
      : undefined;

    if (
      !isDefined(targetCreateFieldAction) ||
      groupedUniversalIdentifiers.has(
        targetCreateFieldAction.flatEntity.universalIdentifier,
      )
    ) {
      groups.push([createFieldAction]);
      continue;
    }

    groupedUniversalIdentifiers.add(
      targetCreateFieldAction.flatEntity.universalIdentifier,
    );
    groups.push([createFieldAction, targetCreateFieldAction]);
  }

  return groups;
};

const groupCreateActions = <TMetadataName extends AllMetadataName>({
  metadataName,
  createActions,
  isInsertBatchingEnabled,
}: {
  metadataName: TMetadataName;
  createActions: MetadataUniversalWorkspaceMigrationAction<
    TMetadataName,
    'create'
  >[];
  isInsertBatchingEnabled?: boolean;
}): MetadataUniversalWorkspaceMigrationAction<TMetadataName, 'create'>[][] => {
  if (isInsertBatchingEnabled) {
    return createActions.length > 0 ? [createActions] : [];
  }

  if (metadataName === 'fieldMetadata') {
    return groupRelationFieldPairs(
      createActions as UniversalCreateFieldAction[],
    ) as MetadataUniversalWorkspaceMigrationAction<TMetadataName, 'create'>[][];
  }

  return createActions.map((createAction) => [createAction]);
};

const foldMetadataCreateActions = <TMetadataName extends AllMetadataName>({
  orchestratorActionsReport,
  metadataName,
  isInsertBatchingEnabled,
}: {
  orchestratorActionsReport: OrchestratorActionsReport;
  metadataName: TMetadataName;
  isInsertBatchingEnabled?: boolean;
}) => {
  const metadataActionsRecord = orchestratorActionsReport[metadataName];

  const foldedCreateActions = groupCreateActions({
    metadataName,
    createActions: metadataActionsRecord.create,
    isInsertBatchingEnabled,
  }).map(([firstCreateAction, ...additionalCreateActions]) =>
    additionalCreateActions.length > 0
      ? { ...firstCreateAction, additionalCreateActions }
      : firstCreateAction,
  );

  orchestratorActionsReport[metadataName] = {
    ...metadataActionsRecord,
    create: foldedCreateActions,
  } as OrchestratorActionsReport[TMetadataName];
};

export const aggregateSameTypeCreateActions = ({
  orchestratorActionsReport,
  isInsertBatchingEnabled,
}: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport => {
  const aggregatedOrchestratorActionsReport = { ...orchestratorActionsReport };

  for (const metadataName of Object.keys(
    orchestratorActionsReport,
  ) as AllMetadataName[]) {
    foldMetadataCreateActions({
      orchestratorActionsReport: aggregatedOrchestratorActionsReport,
      metadataName,
      isInsertBatchingEnabled,
    });
  }

  return aggregatedOrchestratorActionsReport;
};
