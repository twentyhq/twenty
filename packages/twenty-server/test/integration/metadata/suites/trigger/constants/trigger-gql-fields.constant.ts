export const TRIGGER_GQL_FIELDS = `
  id
  universalIdentifier
  applicationId
  type
  isActive
  logicFunctionId
  agentId
  workflowId
  targetSettings
  settings {
    __typename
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
`;
