import { gql } from '@apollo/client';

import { TRIGGER_FRAGMENT } from '@/triggers/graphql/fragments/triggerFragment';

export const FIND_TRIGGERS_OF_TARGET = gql`
  ${TRIGGER_FRAGMENT}
  query FindTriggersOfTarget($logicFunctionId: UUID, $agentId: UUID) {
    triggers(logicFunctionId: $logicFunctionId, agentId: $agentId) {
      ...TriggerFields
    }
  }
`;
