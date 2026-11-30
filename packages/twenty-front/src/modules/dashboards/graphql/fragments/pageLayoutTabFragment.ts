import { PAGE_LAYOUT_WIDGET_FRAGMENT } from '@/page-layout/graphql/fragments/pageLayoutWidgetFragment';
import { gql } from '@apollo/client';

export const PAGE_LAYOUT_TAB_FRAGMENT = gql`
  ${PAGE_LAYOUT_WIDGET_FRAGMENT}
  fragment PageLayoutTabFragment on PageLayoutTab {
    id
    applicationId
    universalIdentifier
    isSystemSideEffect
    title
    icon
    position
    layoutMode
    conditionalAvailability
    widgets {
      ...PageLayoutWidgetFragment
    }
    pageLayoutId
    isActive
    createdAt
    updatedAt
  }
`;
