import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { UNIPILE_HOSTED_AUTH_CANCELED_ERROR_TITLE } from 'src/unipile/constants/unipile-hosted-auth-canceled-error-title.constant';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';

export const linkedinCallbackHandler = async (
  { queryStringParameters }: ConnectionCallbackPayload,
  { workspaceId }: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<ConnectionCallbackResult> => {
  const {
    account_id: accountId,
    error_title: errorTitle,
    error_detail: errorDetail,
  } = queryStringParameters;

  if (errorTitle === UNIPILE_HOSTED_AUTH_CANCELED_ERROR_TITLE) {
    return null;
  }

  if (isNonEmptyString(errorTitle)) {
    throw new Error(
      isNonEmptyString(errorDetail)
        ? `${errorTitle}: ${errorDetail}`
        : errorTitle,
    );
  }

  if (!isNonEmptyString(accountId)) {
    throw new Error('LinkedIn sign-in returned no account');
  }

  const account = await getUnipileAccount(accountId);

  if (account.provider !== 'linkedin') {
    throw new Error(`Unipile account ${accountId} is not a LinkedIn account`);
  }

  if (
    Date.now() - new Date(account.created_at).getTime() >
    UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS
  ) {
    throw new Error(
      `Unipile account ${accountId} was not created by this sign-in`,
    );
  }

  const claimingWorkspaceId = await getUnipileAccountClaimingWorkspaceId(
    account.id,
  );

  // The account id comes from the redirect query string, which anyone can forge
  if (
    isNonEmptyString(claimingWorkspaceId) &&
    claimingWorkspaceId !== workspaceId
  ) {
    throw new Error(
      `Unipile account ${account.id} is connected in another workspace`,
    );
  }

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });

  return {
    externalAccountId: account.id,
    handle: account.name ?? account.user_id,
    ...(isNonEmptyString(account.name) ? { name: account.name } : {}),
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_CALLBACK_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-callback',
  description:
    'Confirms the LinkedIn account Unipile redirected back with after sign-in.',
  timeoutSeconds: 10,
  handler: linkedinCallbackHandler,
});
