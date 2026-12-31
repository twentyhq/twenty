import { gql } from '@apollo/client';

import { TRIGGER_FRAGMENT } from '@/triggers/graphql/fragments/triggerFragment';

export const DELETE_TRIGGER = gql`
  ${TRIGGER_FRAGMENT}
  mutation DeleteTrigger($input: DeleteTriggerInput!) {
    deleteTrigger(input: $input) {
      ...TriggerFields
    }
  }
`;
