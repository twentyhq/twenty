import gql from 'graphql-tag';
import { type SyncApplicationManifestInput } from 'test/integration/metadata/suites/application/utils/sync-application-query-factory.util';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type TriggerApplyApplicationFactoryInput = {
  manifest: SyncApplicationManifestInput;
  installedApplications?: { universalIdentifier: string; version?: string }[];
  inferDeletionFromMissingEntities?: boolean;
  approvedDeletionUniversalIdentifiers?: string[];
};

export const triggerApplyApplicationQueryFactory = ({
  input: { approvedDeletionUniversalIdentifiers = [], ...input },
  gqlFields = 'jobId',
}: PerformMetadataQueryParams<TriggerApplyApplicationFactoryInput>) => ({
  query: gql`
    mutation TriggerApplyApplication(
      $manifest: JSON!
      $installedApplications: [DeclaredInstalledApplicationInput!]
      $inferDeletionFromMissingEntities: Boolean
      $approvedDeletionUniversalIdentifiers: [String!]!
    ) {
      triggerApplyApplication(
        manifest: $manifest
        installedApplications: $installedApplications
        inferDeletionFromMissingEntities: $inferDeletionFromMissingEntities
        approvedDeletionUniversalIdentifiers: $approvedDeletionUniversalIdentifiers
      ) {
        ${gqlFields}
      }
    }
  `,
  variables: { ...input, approvedDeletionUniversalIdentifiers },
});
