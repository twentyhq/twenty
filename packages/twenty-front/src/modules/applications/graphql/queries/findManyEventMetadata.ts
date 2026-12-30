import { gql } from '@apollo/client';

export const FIND_MANY_EVENT_METADATA = gql`
  query FindManyEventMetadata {
    findManyEventMetadata {
      id
      universalIdentifier
      applicationId
      name
      label
      description
      icon
      schema
      supportsTriggers
      canStartTrigger
    }
  }
`;
