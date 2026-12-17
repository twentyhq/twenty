import gql from 'graphql-tag';

import { FRONT_COMPONENT_RENDERER_FRAGMENT } from '@/front-components/graphql/fragments/frontComponentRendererFragment';

export const FIND_FRONT_COMPONENTS_BY_IDS = gql`
  ${FRONT_COMPONENT_RENDERER_FRAGMENT}
  query FindFrontComponentsByIds($ids: [UUID!]!) {
    frontComponentsByIds(ids: $ids) {
      ...FrontComponentRendererFields
    }
  }
`;
