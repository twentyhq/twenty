import gql from 'graphql-tag';

export const findApplicationFilesQueryFactory = ({
  applicationUniversalIdentifier,
}: {
  applicationUniversalIdentifier: string;
}) => ({
  query: gql`
    query FindApplicationFiles($applicationUniversalIdentifier: String!) {
      findApplicationFiles(
        applicationUniversalIdentifier: $applicationUniversalIdentifier
      ) {
        fileFolder
        path
        sha256
      }
    }
  `,
  variables: { applicationUniversalIdentifier },
});
