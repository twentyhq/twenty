import { PAGE_LAYOUT_FILTER_FRAGMENT } from '@/dashboards/graphql/fragments/pageLayoutFilterFragment';
import { PAGE_LAYOUT_FRAGMENT } from '@/dashboards/graphql/fragments/pageLayoutFragment';
import { gql } from '@apollo/client';

export const FIND_ONE_PAGE_LAYOUT = gql`
  ${PAGE_LAYOUT_FRAGMENT}
  ${PAGE_LAYOUT_FILTER_FRAGMENT}
  query FindOnePageLayout($id: String!) {
    getPageLayout(id: $id) {
      ...PageLayoutFragment
      filters {
        ...PageLayoutFilterFragment
      }
    }
  }
`;
