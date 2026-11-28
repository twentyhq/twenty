import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type RunConnectionCheckFactoryInput = {
  connectedAccountId: string;
};

const DEFAULT_RUN_CONNECTION_CHECK_GQL_FIELDS = `
  status
`;

export const runConnectionCheckQueryFactory = ({
  input,
  gqlFields = DEFAULT_RUN_CONNECTION_CHECK_GQL_FIELDS,
}: PerformMetadataQueryParams<RunConnectionCheckFactoryInput>) => ({
  query: gql`
    mutation RunConnectionCheck($connectedAccountId: UUID!) {
      runConnectionCheck(connectedAccountId: $connectedAccountId) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    connectedAccountId: input.connectedAccountId,
  },
});
