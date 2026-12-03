import { isDefined } from 'twenty-shared/utils';

import { splitUniversalCreateActionPerFlatEntity } from 'src/engine/workspace-manager/workspace-migration/utils/split-universal-create-action-per-flat-entity.util';
import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';

export const aggregateRelationFieldPairs = ({
  orchestratorActionsReport,
}: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport => {
  const singleFieldCreateByUniversalIdentifier = new Map(
    orchestratorActionsReport.fieldMetadata.create
      .flatMap(splitUniversalCreateActionPerFlatEntity)
      .map((singleFieldCreate) => [
        singleFieldCreate.universalFlatEntity.universalIdentifier,
        singleFieldCreate,
      ]),
  );

  const processedFieldUniversalIdentifiers = new Set<string>();
  const aggregatedCreateFieldActions: UniversalCreateFieldAction[] = [];

  for (const [
    universalIdentifier,
    { universalFlatEntity, singleEntityAction },
  ] of singleFieldCreateByUniversalIdentifier) {
    if (processedFieldUniversalIdentifiers.has(universalIdentifier)) {
      continue;
    }

    processedFieldUniversalIdentifiers.add(universalIdentifier);

    const targetUniversalIdentifier =
      universalFlatEntity.relationTargetFieldMetadataUniversalIdentifier;

    if (!isDefined(targetUniversalIdentifier)) {
      aggregatedCreateFieldActions.push(singleEntityAction);
      continue;
    }

    const targetAction = singleFieldCreateByUniversalIdentifier.get(
      targetUniversalIdentifier,
    )?.singleEntityAction;

    if (
      !isDefined(targetAction) ||
      processedFieldUniversalIdentifiers.has(targetUniversalIdentifier)
    ) {
      aggregatedCreateFieldActions.push(singleEntityAction);
      continue;
    }

    processedFieldUniversalIdentifiers.add(targetUniversalIdentifier);

    aggregatedCreateFieldActions.push({
      type: 'create',
      metadataName: 'fieldMetadata',
      flatEntities: [
        ...singleEntityAction.flatEntities,
        ...targetAction.flatEntities,
      ],
      idByUniversalIdentifier: {
        ...singleEntityAction.idByUniversalIdentifier,
        ...targetAction.idByUniversalIdentifier,
      },
    });
  }

  return {
    ...orchestratorActionsReport,
    fieldMetadata: {
      ...orchestratorActionsReport.fieldMetadata,
      create: aggregatedCreateFieldActions,
    },
  };
};
