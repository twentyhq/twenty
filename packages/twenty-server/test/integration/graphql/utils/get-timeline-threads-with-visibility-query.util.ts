import gql from 'graphql-tag';

export const GET_TIMELINE_THREADS_WITH_VISIBILITY_QUERY = gql`
  query GetTimelineThreadsFromObjectRecord(
    $objectNameSingular: String!
    $recordId: UUID!
    $page: Int!
    $pageSize: Int!
  ) {
    getTimelineThreadsFromObjectRecord(
      objectNameSingular: $objectNameSingular
      recordId: $recordId
      page: $page
      pageSize: $pageSize
    ) {
      totalNumberOfThreads
      timelineThreads {
        id
        subject
        lastMessageBody
        numberOfMessagesInThread
        visibility
      }
    }
  }
`;
