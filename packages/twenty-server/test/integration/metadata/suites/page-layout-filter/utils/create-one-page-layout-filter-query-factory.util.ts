import gql from 'graphql-tag';
import { PAGE_LAYOUT_FILTER_GQL_FIELDS } from 'test/integration/metadata/suites/page-layout-filter/constants/page-layout-filter-gql-fields.constant';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type CreatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/create-page-layout-filter.input';

export type CreateOnePageLayoutFilterFactoryInput = CreatePageLayoutFilterInput;

export const createOnePageLayoutFilterQueryFactory = ({
  input,
  gqlFields = PAGE_LAYOUT_FILTER_GQL_FIELDS,
}: PerformMetadataQueryParams<CreateOnePageLayoutFilterFactoryInput>) => ({
  query: gql`
    mutation CreatePageLayoutFilter($input: CreatePageLayoutFilterInput!) {
      createPageLayoutFilter(input: $input) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    input,
  },
});
