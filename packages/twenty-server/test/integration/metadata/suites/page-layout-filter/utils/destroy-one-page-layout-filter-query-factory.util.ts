import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type DestroyOnePageLayoutFilterFactoryInput = {
  id: string;
};

export const destroyOnePageLayoutFilterQueryFactory = ({
  input,
}: PerformMetadataQueryParams<DestroyOnePageLayoutFilterFactoryInput>) => ({
  query: gql`
    mutation DestroyPageLayoutFilter($id: String!) {
      destroyPageLayoutFilter(id: $id)
    }
  `,
  variables: {
    id: input.id,
  },
});
