import { gql } from '@apollo/client';

export const UPDATE_EVENT_STREAM_QUERIES_MUTATION = gql`
  mutation UpdateEventStreamQueries(
    $input: WorkspaceEventStreamQueryChangesInput!
  ) {
    updateEventStreamQueries(input: $input)
  }
`;
