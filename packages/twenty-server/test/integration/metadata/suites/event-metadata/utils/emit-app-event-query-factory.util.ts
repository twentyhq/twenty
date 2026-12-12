import gql from 'graphql-tag';

import { type EmitAppEventInput } from 'src/engine/metadata-modules/event-metadata/dtos/emit-app-event.input';

export const emitAppEventQueryFactory = ({
  input,
}: {
  input: EmitAppEventInput;
}) => ({
  query: gql`
    mutation EmitAppEvent($input: EmitAppEventInput!) {
      emitAppEvent(input: $input) {
        id
        occurredAt
      }
    }
  `,
  variables: { input },
});
