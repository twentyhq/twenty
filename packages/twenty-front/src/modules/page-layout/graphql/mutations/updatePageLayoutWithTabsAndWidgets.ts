import { PAGE_LAYOUT_FILTER_FRAGMENT } from '@/dashboards/graphql/fragments/pageLayoutFilterFragment';
import { PAGE_LAYOUT_TAB_FRAGMENT } from '@/dashboards/graphql/fragments/pageLayoutTabFragment';
import { gql } from '@apollo/client';

export const UPDATE_PAGE_LAYOUT_WITH_TABS_AND_WIDGETS = gql`
  ${PAGE_LAYOUT_TAB_FRAGMENT}
  ${PAGE_LAYOUT_FILTER_FRAGMENT}
  mutation UpdatePageLayoutWithTabsAndWidgets(
    $id: String!
    $input: UpdatePageLayoutWithTabsInput!
  ) {
    updatePageLayoutWithTabsAndWidgets(id: $id, input: $input) {
      id
      applicationId
      name
      type
      objectMetadataId
      universalIdentifier
      isSystemSideEffect
      isFirstTabPinned
      isFullWidth
      defaultTabToFocusOnMobileAndSidePanelId
      createdAt
      updatedAt
      deletedAt
      filters {
        ...PageLayoutFilterFragment
      }
      tabs {
        ...PageLayoutTabFragment
      }
    }
  }
`;
