import { gql } from '@apollo/client';

export const TRIGGER_FRAGMENT = gql`
  fragment TriggerFields on Trigger {
    id
    applicationId
    type
    isActive
    logicFunctionId
    agentId
    settings {
      ... on TriggerCronSettings {
        pattern
        spreadMs
      }
      ... on TriggerDatabaseEventSettings {
        objectMetadataId
        action
        watchedFieldMetadataIds
        batchMode
        condition
      }
      ... on TriggerAppEventSettings {
        eventUniversalIdentifier
        connectedAccountId
        condition
      }
      ... on TriggerRouteSettings {
        path
        httpMethods
        isAuthRequired
        forwardedRequestHeaders
      }
    }
    createdAt
    updatedAt
  }
`;
