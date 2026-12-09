import gql from 'graphql-tag';

export const findUnchangedApplicationFilesQueryFactory = ({
  applicationUniversalIdentifier,
  files,
}: {
  applicationUniversalIdentifier: string;
  files: { fileFolder: string; filePath: string; sha256: string }[];
}) => ({
  query: gql`
    query FindUnchangedApplicationFiles(
      $applicationUniversalIdentifier: String!
      $files: [ApplicationFileChecksumInput!]!
    ) {
      findUnchangedApplicationFiles(
        applicationUniversalIdentifier: $applicationUniversalIdentifier
        files: $files
      ) {
        fileFolder
        filePath
      }
    }
  `,
  variables: { applicationUniversalIdentifier, files },
});
