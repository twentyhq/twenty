import gql from 'graphql-tag';

import { FRONT_COMPONENT_RENDERER_FRAGMENT } from '@/front-components/graphql/fragments/frontComponentRendererFragment';

export const FIND_ONE_FRONT_COMPONENT = gql`
  ${FRONT_COMPONENT_RENDERER_FRAGMENT}
  query FindOneFrontComponent($id: UUID!) {
    frontComponent(id: $id) {
      ...FrontComponentRendererFields
    }
  }
`;
