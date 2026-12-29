import { gql } from '@apollo/client';

export const LOGIC_FUNCTION_FRAGMENT = gql`
  fragment LogicFunctionFields on LogicFunction {
    id
    name
    description
    runtime
    timeoutSeconds
    executionMode
    sourceHandlerPath
    handlerName
    serverRouteTriggerSettings
    toolTriggerSettings
    workflowActionTriggerSettings
    applicationId
    universalIdentifier
    createdAt
    updatedAt
  }
`;
