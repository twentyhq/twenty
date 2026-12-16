import gql from 'graphql-tag';

export const findNavigationMenuItemQueryFactory = ({ id }: { id: string }) => ({
  query: gql`
    query NavigationMenuItemById($id: UUID!) {
      navigationMenuItem(id: $id) {
        id
      }
    }
  `,
  variables: { id },
});
