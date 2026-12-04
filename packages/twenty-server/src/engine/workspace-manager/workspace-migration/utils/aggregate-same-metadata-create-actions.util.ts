import { METADATA_NAMES_WITH_AGGREGATED_CREATE_ACTIONS } from 'src/engine/workspace-manager/workspace-migration/constant/metadata-names-with-aggregated-create-actions.constant';
import { type AggregateOrchestratorActionsReportArgs } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-aggregate-orchestrator-actions-report-args.type';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

export const aggregateSameMetadataCreateActions = ({
  orchestratorActionsReport,
}: AggregateOrchestratorActionsReportArgs): OrchestratorActionsReport =>
  METADATA_NAMES_WITH_AGGREGATED_CREATE_ACTIONS.reduce(
    (currentOrchestratorActionsReport, metadataName) => {
      const createActions =
        currentOrchestratorActionsReport[metadataName].create;

      if (createActions.length <= 1) {
        return currentOrchestratorActionsReport;
      }

      return {
        ...currentOrchestratorActionsReport,
        [metadataName]: {
          ...currentOrchestratorActionsReport[metadataName],
          create: [
            {
              type: 'create',
              metadataName,
              flatEntities: createActions.flatMap(
                ({ flatEntities }) => flatEntities,
              ),
              createdEntityIdByUniversalIdentifier: createActions.reduce<
                Record<string, string>
              >(
                (createdEntityIdByUniversalIdentifier, createAction) => ({
                  ...createdEntityIdByUniversalIdentifier,
                  ...createAction.createdEntityIdByUniversalIdentifier,
                }),
                {},
              ),
            },
          ],
        },
      };
    },
    orchestratorActionsReport,
  );
