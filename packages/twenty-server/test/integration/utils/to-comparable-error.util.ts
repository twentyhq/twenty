import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export const toComparableError = ({
  response,
  requestedId,
}: {
  response: { errors?: BaseGraphQLError[] };
  requestedId: string;
}) => ({
  code: response.errors?.[0]?.extensions?.code,
  message: response.errors?.[0]?.message.split(requestedId).join('<id>'),
});
