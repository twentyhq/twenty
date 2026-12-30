import gql from 'graphql-tag';

export const trackAnalyticsQueryFactory = ({
  event,
  properties,
}: {
  event: string;
  properties: Record<string, unknown>;
}) => ({
  query: gql`
    mutation TrackAnalytics($event: String, $properties: JSON) {
      trackAnalytics(type: TRACK, event: $event, properties: $properties) {
        success
      }
    }
  `,
  variables: { event, properties },
});
