import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type UpdateMessageChannelInput } from 'src/engine/metadata-modules/message-channel/dtos/update-message-channel.input';

export type UpdateMessageChannelFactoryInput = UpdateMessageChannelInput;

export const updateMessageChannelQueryFactory = ({
  input,
}: PerformMetadataQueryParams<UpdateMessageChannelFactoryInput>) => ({
  query: gql`
    mutation UpdateMessageChannel($input: UpdateMessageChannelInput!) {
      updateMessageChannel(input: $input) {
        id
      }
    }
  `,
  variables: { input },
});
