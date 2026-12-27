import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type UpdateMessageFolderInput } from 'src/engine/metadata-modules/message-folder/dtos/update-message-folder.input';

export type UpdateMessageFolderFactoryInput = UpdateMessageFolderInput;

export const updateMessageFolderQueryFactory = ({
  input,
}: PerformMetadataQueryParams<UpdateMessageFolderFactoryInput>) => ({
  query: gql`
    mutation UpdateMessageFolder($input: UpdateMessageFolderInput!) {
      updateMessageFolder(input: $input) {
        id
      }
    }
  `,
  variables: { input },
});
