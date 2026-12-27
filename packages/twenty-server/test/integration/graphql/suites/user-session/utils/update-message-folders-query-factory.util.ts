import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type UpdateMessageFoldersInput } from 'src/engine/metadata-modules/message-folder/dtos/update-message-folder.input';

export type UpdateMessageFoldersFactoryInput = UpdateMessageFoldersInput;

export const updateMessageFoldersQueryFactory = ({
  input,
}: PerformMetadataQueryParams<UpdateMessageFoldersFactoryInput>) => ({
  query: gql`
    mutation UpdateMessageFolders($input: UpdateMessageFoldersInput!) {
      updateMessageFolders(input: $input) {
        id
      }
    }
  `,
  variables: { input },
});
