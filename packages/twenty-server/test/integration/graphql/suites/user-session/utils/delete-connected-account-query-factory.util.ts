import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type DeleteConnectedAccountFactoryInput = {
  id: string;
};

export const deleteConnectedAccountQueryFactory = ({
  input,
}: PerformMetadataQueryParams<DeleteConnectedAccountFactoryInput>) => ({
  query: gql`
    mutation DeleteConnectedAccount($id: UUID!) {
      deleteConnectedAccount(id: $id) {
        id
      }
    }
  `,
  variables: { id: input.id },
});
