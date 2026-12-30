import { gql } from '@apollo/client';

export const FIND_EVENT_LISTENERS = gql`
  query FindEventListeners($eventUniversalIdentifier: UUID!) {
    eventListeners(eventUniversalIdentifier: $eventUniversalIdentifier) {
      triggerId
      name
      isActive
      logicFunctionId
      agentId
      workflowId
    }
  }
`;
