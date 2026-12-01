import gql from 'graphql-tag';
import { PAGE_LAYOUT_FILTER_GQL_FIELDS } from 'test/integration/metadata/suites/page-layout-filter/constants/page-layout-filter-gql-fields.constant';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type FindPageLayoutFiltersFactoryInput = {
  pageLayoutId: string;
};

export const findPageLayoutFiltersQueryFactory = ({
  input,
  gqlFields = PAGE_LAYOUT_FILTER_GQL_FIELDS,
}: PerformMetadataQueryParams<FindPageLayoutFiltersFactoryInput>) => ({
  query: gql`
    query GetPageLayoutFilters($pageLayoutId: String!) {
      getPageLayoutFilters(pageLayoutId: $pageLayoutId) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    pageLayoutId: input.pageLayoutId,
  },
});
