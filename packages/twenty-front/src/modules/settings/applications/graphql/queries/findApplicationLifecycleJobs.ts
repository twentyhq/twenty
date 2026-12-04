import gql from 'graphql-tag';

export const FIND_APPLICATION_LIFECYCLE_JOBS = gql`
  query FindApplicationLifecycleJobs {
    findApplicationLifecycleJobs {
      universalIdentifier
      operation
      jobStatus {
        jobId
        state
        progress
      }
    }
  }
`;
