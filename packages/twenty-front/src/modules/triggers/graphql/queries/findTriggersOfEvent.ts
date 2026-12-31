import { gql } from '@apollo/client';

export const FIND_TRIGGERS_OF_EVENT = gql`
  query FindTriggersOfEvent($eventUniversalIdentifier: UUID!) {
    triggersOfEvent(eventUniversalIdentifier: $eventUniversalIdentifier) {
      id
      isActive
      logicFunctionId
      agentId
      workflowId
      targetName
    }
  }
`;
