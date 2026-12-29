import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataSideEffectWarning } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { type OrchestratorFailureReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';

// Same contract as the builder (WorkspaceMigrationOrchestratorFailedResult):
// collisions and handler failures are merged into a single OrchestratorFailureReport
// so callers handle side-effect and builder failures through one uniform channel.
export type MetadataSideEffectExpansionResult =
  | {
      status: 'success';
      allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
      cascadeDeletionParentByUniversalIdentifier: Record<string, string>;
      warnings: MetadataSideEffectWarning[];
    }
  | {
      status: 'fail';
      report: OrchestratorFailureReport;
    };
