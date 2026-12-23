import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { isString } from '@sniptt/guards';

export const getRunIdentityNotHeldReason = (
  error: unknown,
): string | undefined => {
  if (!CombinedGraphQLErrors.is(error)) {
    return undefined;
  }

  const refusal = error.errors.find(
    ({ extensions }) => extensions?.subCode === 'RUN_IDENTITY_NOT_HELD',
  );
  const reason = refusal?.extensions?.userFriendlyMessage;

  return isString(reason) ? reason : refusal?.message;
};
