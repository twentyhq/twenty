import { isArray } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { CliError } from '@/output/cli-error';

export const isDeferredWorkspaceOperationsInProgressError = (
  error: unknown,
) => {
  if (!(error instanceof CliError) || error.code !== 'GRAPHQL_ERROR') {
    return false;
  }

  const errors = error.details?.errors;

  return (
    isArray(errors) &&
    errors.some(
      (entry: unknown) =>
        isPlainObject(entry) &&
        entry.code === 'CONFLICT' &&
        entry.subCode === 'DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS',
    )
  );
};
