import gql from 'graphql-tag';
import { PAGE_LAYOUT_FILTER_GQL_FIELDS } from 'test/integration/metadata/suites/page-layout-filter/constants/page-layout-filter-gql-fields.constant';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';

export type UpdateOnePageLayoutFilterFactoryInput = {
  id: string;
} & UpdatePageLayoutFilterInput;

export const updateOnePageLayoutFilterQueryFactory = ({
  input: { id, ...update },
  gqlFields = PAGE_LAYOUT_FILTER_GQL_FIELDS,
}: PerformMetadataQueryParams<UpdateOnePageLayoutFilterFactoryInput>) => ({
  query: gql`
    mutation UpdatePageLayoutFilter($id: String!, $input: UpdatePageLayoutFilterInput!) {
      updatePageLayoutFilter(id: $id, input: $input) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    id,
    input: update,
  },
});
