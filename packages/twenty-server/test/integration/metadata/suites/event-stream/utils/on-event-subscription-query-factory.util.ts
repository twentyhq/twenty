export const onEventSubscriptionQueryFactory = ({
  eventStreamId,
}: {
  eventStreamId: string;
}) => ({
  query: `
    subscription OnEventSubscription($eventStreamId: String!) {
      onEventSubscription(eventStreamId: $eventStreamId) {
        eventStreamId
        objectRecordEventsWithQueryIds {
          queryIds
          objectRecordEvent {
            action
            objectNameSingular
            recordId
          }
        }
      }
    }
  `,
  variables: { eventStreamId },
});
