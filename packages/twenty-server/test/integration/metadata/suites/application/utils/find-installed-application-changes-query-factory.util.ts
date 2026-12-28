import gql from 'graphql-tag';
import { type SyncApplicationManifestInput } from 'test/integration/metadata/suites/application/utils/sync-application-query-factory.util';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type FindInstalledApplicationChangesFactoryInput = {
  universalIdentifier: string;
  installedApplications: { universalIdentifier: string; version?: string }[];
  inferDeletionFromMissingEntities?: boolean;
  manifest?: SyncApplicationManifestInput;
};

const DEFAULT_INSTALLED_APPLICATION_CHANGE_GQL_FIELDS = `
  type
  universalIdentifier
  name
  currentVersion
  targetVersion
  requestedCapabilities
`;

export const findInstalledApplicationChangesQueryFactory = ({
  input,
  gqlFields = DEFAULT_INSTALLED_APPLICATION_CHANGE_GQL_FIELDS,
}: PerformMetadataQueryParams<FindInstalledApplicationChangesFactoryInput>) => ({
  query: gql`
    query FindInstalledApplicationChanges(
      $universalIdentifier: String!
      $installedApplications: [DeclaredInstalledApplicationInput!]!
      $inferDeletionFromMissingEntities: Boolean
      $manifest: JSON
    ) {
      findInstalledApplicationChanges(
        universalIdentifier: $universalIdentifier
        installedApplications: $installedApplications
        inferDeletionFromMissingEntities: $inferDeletionFromMissingEntities
        manifest: $manifest
      ) {
        ${gqlFields}
      }
    }
  `,
  variables: input,
});
