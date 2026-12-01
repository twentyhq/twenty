import gql from 'graphql-tag';
import { PAGE_LAYOUT_FILTER_GQL_FIELDS } from 'test/integration/metadata/suites/page-layout-filter/constants/page-layout-filter-gql-fields.constant';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type FindOnePageLayoutFilterFactoryInput = {
  id: string;
};

export const findOnePageLayoutFilterQueryFactory = ({
  input,
  gqlFields = PAGE_LAYOUT_FILTER_GQL_FIELDS,
}: PerformMetadataQueryParams<FindOnePageLayoutFilterFactoryInput>) => ({
  query: gql`
    query GetPageLayoutFilter($id: String!) {
      getPageLayoutFilter(id: $id) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    id: input.id,
  },
});
