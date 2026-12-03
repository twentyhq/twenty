import { VIEW_FIELD_FRAGMENT } from '@/views/graphql/fragments/viewFieldFragment';
import { gql } from '@apollo/client';

export const VIEW_FIELD_GROUP_FRAGMENT = gql`
  ${VIEW_FIELD_FRAGMENT}
  fragment ViewFieldGroupFragment on ViewFieldGroup {
    id
    name
    position
    isVisible
    isCollapsedByDefault
    viewId
    isActive
    createdAt
    updatedAt
    viewFields {
      ...ViewFieldFragment
    }
  }
`;
