import { gql } from '@apollo/client';

import { TRIGGER_FRAGMENT } from '@/triggers/graphql/fragments/triggerFragment';

export const UPDATE_TRIGGER = gql`
  ${TRIGGER_FRAGMENT}
  mutation UpdateTrigger($input: UpdateTriggerInput!) {
    updateTrigger(input: $input) {
      ...TriggerFields
    }
  }
`;
