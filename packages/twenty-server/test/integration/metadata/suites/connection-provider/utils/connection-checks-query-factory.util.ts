import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type ConnectionChecksFactoryInput = {
  connectionProviderId: string;
};

const DEFAULT_CONNECTION_CHECKS_GQL_FIELDS = `
  connectedAccountId
  result {
    status
  }
`;

export const connectionChecksQueryFactory = ({
  input,
  gqlFields = DEFAULT_CONNECTION_CHECKS_GQL_FIELDS,
}: PerformMetadataQueryParams<ConnectionChecksFactoryInput>) => ({
  query: gql`
    query ConnectionChecks($connectionProviderId: UUID!) {
      connectionChecks(connectionProviderId: $connectionProviderId) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    connectionProviderId: input.connectionProviderId,
  },
});
