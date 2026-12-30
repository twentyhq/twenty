import gql from 'graphql-tag';

export const eventListenersQueryFactory = ({
  eventUniversalIdentifier,
}: {
  eventUniversalIdentifier: string;
}) => ({
  query: gql`
    query EventListeners($eventUniversalIdentifier: UUID!) {
      eventListeners(eventUniversalIdentifier: $eventUniversalIdentifier) {
        name
        isActive
        agentId
        workflowId
      }
    }
  `,
  variables: { eventUniversalIdentifier },
});
