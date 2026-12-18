import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/messenger-unipile.constant';
import { MESSENGER_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { recordMessengerUnipileAccountLinkedAt } from 'src/logic-functions/utils/messenger-unipile-account-linked-at-kv.util';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { getMessengerProfileHandle } from 'src/logic-functions/utils/get-messenger-profile-handle.util';
import { getMessengerUserName } from 'src/logic-functions/utils/get-messenger-user-name.util';
import { toMessengerName } from 'src/logic-functions/utils/to-messenger-name.util';
import { getMessengerAccountHandle } from 'src/logic-functions/utils/get-messenger-account-handle.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';

const MESSENGER_CALLBACK_TIMEOUT_SECONDS = 10;

const MESSENGER_CALLBACK_DEADLINE_MARGIN_MILLISECONDS = 1000;

// Unipile refuses a number already linked and names the existing account in the detail
const getAlreadyLinkedMessengerAccountOrThrow = async ({
  errorTitle,
  errorDetail,
  workspaceId,
}: {
  errorTitle: string;
  errorDetail: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  if (!isNonEmptyString(errorDetail)) {
    throw new Error(errorTitle);
  }

  const claimingWorkspaceId =
    await getUnipileAccountClaimingWorkspaceId(errorDetail);

  if (
    isNonEmptyString(claimingWorkspaceId) &&
    claimingWorkspaceId !== workspaceId
  ) {
    throw new Error(
      'This Messenger account is already connected in another workspace. Disconnect it there to connect it here.',
    );
  }

  // Only this workspace's claim proves the already linked account is ours to reconnect
  if (claimingWorkspaceId === workspaceId) {
    const account = await getUnipileAccount(errorDetail);

    if (account.provider === 'facebook') {
      return account;
    }
  }

  throw new Error(`${errorTitle}: ${errorDetail}`);
};

const getRedirectedMessengerAccountOrThrow = async ({
  accountId,
  workspaceId,
}: {
  accountId: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  if (!isNonEmptyString(accountId)) {
    throw new Error('Messenger linking returned no account');
  }

  const account = await getUnipileAccount(accountId);

  if (account.provider !== 'facebook') {
    throw new Error(`Unipile account ${accountId} is not a Messenger account`);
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

  return account;
};

const getLinkedMessengerAccountOrThrow = async ({
  accountId,
  errorTitle,
  errorDetail,
  workspaceId,
}: {
  accountId: string | undefined;
  errorTitle: string | undefined;
  errorDetail: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  if (isNonEmptyString(errorTitle)) {
    return getAlreadyLinkedMessengerAccountOrThrow({
      errorTitle,
      errorDetail,
      workspaceId,
    });
  }

  return getRedirectedMessengerAccountOrThrow({ accountId, workspaceId });
};

export const messengerCallbackHandler = async (
  { queryStringParameters }: ConnectionCallbackPayload,
  { workspaceId }: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<ConnectionCallbackResult> => {
  const deadlineAtMs =
    Date.now() +
    MESSENGER_CALLBACK_TIMEOUT_SECONDS * 1000 -
    MESSENGER_CALLBACK_DEADLINE_MARGIN_MILLISECONDS;
  const {
    account_id: accountId,
    error_title: errorTitle,
    error_detail: errorDetail,
  } = queryStringParameters;

  const account = await getLinkedMessengerAccountOrThrow({
    accountId,
    errorTitle,
    errorDetail,
    workspaceId,
  });

  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + MESSENGER_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  );
  const profile =
    profileDeadlineAtMs > Date.now()
      ? await getUnipileUser({
          accountId: account.id,
          userId: 'me',
          deadlineAtMs: profileDeadlineAtMs,
        }).catch(() => undefined)
      : undefined;
  const handle =
    (isDefined(profile) ? getMessengerProfileHandle(profile) : undefined) ??
    getMessengerAccountHandle(account);

  // onConnect needs the username to create the message channel, so refuse before the connection is created
  if (!isDefined(handle)) {
    // An account this workspace already claimed belongs to a connection
    if (
      !isNonEmptyString(errorTitle) &&
      !isNonEmptyString(await getUnipileAccountClaimingWorkspaceId(account.id))
    ) {
      await deleteUnipileAccountOrThrow(account.id).catch(() => undefined);
    }

    throw new Error(
      'This Messenger account shows no profile username, so Twenty cannot link its conversations to people.',
    );
  }

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });
  await recordMessengerUnipileAccountLinkedAt(account.id);

  return {
    externalAccountId: account.id,
    handle,
    name:
      (isDefined(profile)
        ? toMessengerName(getMessengerUserName(profile))
        : undefined) ?? formatMessengerHandle(handle),
  };
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_CALLBACK_UNIVERSAL_IDENTIFIER,
  name: 'messenger-callback',
  description:
    'Confirms the Messenger account Unipile redirected back with once the member signed in. Reuses an account already connected in this workspace to reconnect it, and refuses one connected in another workspace.',
  timeoutSeconds: MESSENGER_CALLBACK_TIMEOUT_SECONDS,
  handler: messengerCallbackHandler,
});
