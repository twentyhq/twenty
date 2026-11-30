import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type RunConnectionChecksFactoryInput = {
  applicationId: string;
};

const DEFAULT_RUN_CONNECTION_CHECKS_GQL_FIELDS = `
  connectedAccountId
  result {
    status
  }
`;

export const runConnectionChecksQueryFactory = ({
  input,
  gqlFields = DEFAULT_RUN_CONNECTION_CHECKS_GQL_FIELDS,
}: PerformMetadataQueryParams<RunConnectionChecksFactoryInput>) => ({
  query: gql`
    mutation RunConnectionChecks($applicationId: UUID!) {
      runConnectionChecks(applicationId: $applicationId) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    applicationId: input.applicationId,
  },
});
