import { gql } from '@apollo/client';

import { TRIGGER_FRAGMENT } from '@/triggers/graphql/fragments/triggerFragment';

export const CREATE_TRIGGER = gql`
  ${TRIGGER_FRAGMENT}
  mutation CreateTrigger($input: CreateTriggerInput!) {
    createTrigger(input: $input) {
      ...TriggerFields
    }
  }
`;
