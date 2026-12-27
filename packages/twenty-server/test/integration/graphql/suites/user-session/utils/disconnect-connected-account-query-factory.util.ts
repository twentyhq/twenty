import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type DisconnectConnectedAccountFactoryInput = {
  id: string;
};

export const disconnectConnectedAccountQueryFactory = ({
  input,
}: PerformMetadataQueryParams<DisconnectConnectedAccountFactoryInput>) => ({
  query: gql`
    mutation DisconnectConnectedAccount($id: UUID!) {
      disconnectConnectedAccount(id: $id) {
        id
      }
    }
  `,
  variables: { id: input.id },
});
