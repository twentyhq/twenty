import { gql } from '@apollo/client';
import { NAVIGATION_MENU_ITEM_QUERY_FRAGMENT } from '@/navigation-menu-item/common/graphql/fragments/navigationMenuItemQueryFragment';

export const RESET_NAVIGATION_MENU_HOME_TO_DEFAULT = gql`
  ${NAVIGATION_MENU_ITEM_QUERY_FRAGMENT}
  mutation ResetNavigationMenuHomeToDefault {
    resetNavigationMenuHomeToDefault {
      ...NavigationMenuItemQueryFields
    }
  }
`;
