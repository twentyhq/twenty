import { gql } from '@apollo/client';

export const TRACK_ANALYTICS = gql`
  mutation TrackAnalytics($name: String!, $properties: JSON) {
    trackAnalytics(name: $name, properties: $properties) {
      success
    }
  }
`;
