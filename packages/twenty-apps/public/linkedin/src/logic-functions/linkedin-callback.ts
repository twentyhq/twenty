import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { recordLinkedinUnipileAccountLinkedAt } from 'src/logic-functions/utils/linkedin-unipile-account-linked-at-kv.util';
import { UNIPILE_HOSTED_AUTH_CANCELED_ERROR_TITLE } from 'src/unipile/constants/unipile-hosted-auth-canceled-error-title.constant';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';

const LINKEDIN_CALLBACK_TIMEOUT_SECONDS = 10;

const LINKEDIN_CALLBACK_DEADLINE_MARGIN_MILLISECONDS = 1000;

export const linkedinCallbackHandler = async (
  { queryStringParameters }: ConnectionCallbackPayload,
  { workspaceId }: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<ConnectionCallbackResult> => {
  const deadlineAtMs =
    Date.now() +
    LINKEDIN_CALLBACK_TIMEOUT_SECONDS * 1000 -
    LINKEDIN_CALLBACK_DEADLINE_MARGIN_MILLISECONDS;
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

  // Only an unclaimed account must be new: a reconnect returns one this workspace claimed long ago, which core refuses if it belongs to another connection or member
  if (
    !isNonEmptyString(claimingWorkspaceId) &&
    Date.now() - new Date(account.created_at).getTime() >
      UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS
  ) {
    throw new Error(
      `Unipile account ${accountId} was not created by this sign-in`,
    );
  }

  const profile = await getUnipileUser({
    accountId: account.id,
    userId: 'me',
    deadlineAtMs,
  }).catch(() => undefined);

  // onConnect needs the profile link to create the message channel, so refuse before the connection is created
  if (!isDefined(profile)) {
    // An account this workspace already claimed belongs to a connection
    if (!isNonEmptyString(claimingWorkspaceId)) {
      await deleteUnipileAccountOrThrow(account.id).catch(() => undefined);
    }

    throw new Error(
      'Twenty could not read this LinkedIn profile, so it cannot link its conversations to people. Connect the account again.',
    );
  }

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });
  await recordLinkedinUnipileAccountLinkedAt(account.id);

  return {
    externalAccountId: account.id,
    handle: buildLinkedinProfileHandle(profile),
    ...(isNonEmptyString(account.name) ? { name: account.name } : {}),
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_CALLBACK_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-callback',
  description:
    'Confirms the LinkedIn account Unipile redirected back with after sign-in.',
  timeoutSeconds: LINKEDIN_CALLBACK_TIMEOUT_SECONDS,
  handler: linkedinCallbackHandler,
});
