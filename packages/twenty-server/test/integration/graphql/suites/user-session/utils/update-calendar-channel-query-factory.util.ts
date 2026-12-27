import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type UpdateCalendarChannelInput } from 'src/engine/metadata-modules/calendar-channel/dtos/update-calendar-channel.input';

export type UpdateCalendarChannelFactoryInput = UpdateCalendarChannelInput;

export const updateCalendarChannelQueryFactory = ({
  input,
}: PerformMetadataQueryParams<UpdateCalendarChannelFactoryInput>) => ({
  query: gql`
    mutation UpdateCalendarChannel($input: UpdateCalendarChannelInput!) {
      updateCalendarChannel(input: $input) {
        id
      }
    }
  `,
  variables: { input },
});
