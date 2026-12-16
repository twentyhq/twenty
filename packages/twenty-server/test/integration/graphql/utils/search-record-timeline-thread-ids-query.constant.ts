import gql from 'graphql-tag';

export const SEARCH_RECORD_TIMELINE_THREAD_IDS_QUERY = gql`
  query SearchTimelineThreads(
    $objectNameSingular: String!
    $recordId: UUID!
    $searchInput: String
  ) {
    searchTimelineThreads(
      objectNameSingular: $objectNameSingular
      recordId: $recordId
      searchInput: $searchInput
    ) {
      recordTimelineThreads {
        id
      }
    }
  }
`;
