import gql from 'graphql-tag';
import { type Manifest } from 'twenty-shared/application';

export type SyncApplicationManifestInput = Omit<Manifest, 'logicFunctions'> & {
  logicFunctions: object[];
};

export const syncApplicationQueryFactory = ({
  manifest,
  dryRun,
  inferDeletionFromMissingEntities,
  logicFunctionExecutionMode,
}: {
  manifest: SyncApplicationManifestInput;
  dryRun?: boolean;
  inferDeletionFromMissingEntities?: boolean;
  logicFunctionExecutionMode?: 'LIVE' | 'PREBUILT';
}) => ({
  query: gql`
    mutation SyncApplication(
      $manifest: JSON!
      $dryRun: Boolean
      $inferDeletionFromMissingEntities: Boolean
      $logicFunctionExecutionMode: LogicFunctionExecutionMode
    ) {
      syncApplication(
        manifest: $manifest
        dryRun: $dryRun
        inferDeletionFromMissingEntities: $inferDeletionFromMissingEntities
        logicFunctionExecutionMode: $logicFunctionExecutionMode
      ) {
        applicationUniversalIdentifier
        actions
      }
    }
  `,
  variables: {
    manifest,
    dryRun,
    inferDeletionFromMissingEntities,
    logicFunctionExecutionMode,
  },
});
