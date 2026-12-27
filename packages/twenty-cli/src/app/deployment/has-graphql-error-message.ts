import { isArray, isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { CliError } from '@/output/cli-error';

export const hasGraphqlErrorMessage = ({
  error,
  messagePrefix,
}: {
  error: unknown;
  messagePrefix: string;
}) => {
  if (!(error instanceof CliError) || error.code !== 'GRAPHQL_ERROR') {
    return false;
  }

  const errors = error.details?.errors;

  return (
    isArray(errors) &&
    errors.some(
      (entry: unknown) =>
        isPlainObject(entry) &&
        isString(entry.message) &&
        entry.message.startsWith(messagePrefix),
    )
  );
};
