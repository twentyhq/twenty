import { gql } from '@apollo/client';

export const TRACK_ANALYTICS = gql`
  mutation TrackAnalytics(
    $type: AnalyticsType!
    $name: String
    $properties: JSON
  ) {
    trackAnalytics(type: $type, name: $name, properties: $properties) {
      success
    }
  }
`;
