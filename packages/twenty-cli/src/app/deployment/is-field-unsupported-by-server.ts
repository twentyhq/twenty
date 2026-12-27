import { hasGraphqlErrorMessage } from '@/app/deployment/has-graphql-error-message';

export const isFieldUnsupportedByServer = ({
  error,
  fieldName,
  typeName,
}: {
  error: unknown;
  fieldName: string;
  typeName: string;
}) =>
  hasGraphqlErrorMessage({
    error,
    messagePrefix: `Cannot query field "${fieldName}" on type "${typeName}".`,
  });
