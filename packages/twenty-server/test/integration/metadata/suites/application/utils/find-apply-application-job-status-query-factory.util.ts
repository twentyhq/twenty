import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type FindApplyApplicationJobStatusFactoryInput = {
  universalIdentifier: string;
  jobId: string;
};

const DEFAULT_APPLY_APPLICATION_JOB_STATUS_GQL_FIELDS = `
  jobId
  state
  failedReason
  step
  currentApplicationChange {
    type
    universalIdentifier
  }
  appliedApplicationChanges {
    type
    universalIdentifier
  }
  appliedActions
  unapprovedUninstalls {
    type
    universalIdentifier
  }
  unapprovedActions
`;

export const findApplyApplicationJobStatusQueryFactory = ({
  input,
  gqlFields = DEFAULT_APPLY_APPLICATION_JOB_STATUS_GQL_FIELDS,
}: PerformMetadataQueryParams<FindApplyApplicationJobStatusFactoryInput>) => ({
  query: gql`
    query FindApplyApplicationJobStatus(
      $universalIdentifier: String!
      $jobId: String!
    ) {
      findApplyApplicationJobStatus(
        universalIdentifier: $universalIdentifier
        jobId: $jobId
      ) {
        ${gqlFields}
      }
    }
  `,
  variables: input,
});
