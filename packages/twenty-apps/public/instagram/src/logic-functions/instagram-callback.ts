import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/instagram-unipile.constant';
import { INSTAGRAM_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { recordInstagramUnipileAccountLinkedAt } from 'src/logic-functions/utils/instagram-unipile-account-linked-at-kv.util';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { getInstagramProfileHandle } from 'src/logic-functions/utils/get-instagram-profile-handle.util';
import { getInstagramUserName } from 'src/logic-functions/utils/get-instagram-user-name.util';
import { toInstagramName } from 'src/logic-functions/utils/to-instagram-name.util';
import { getInstagramAccountHandle } from 'src/logic-functions/utils/get-instagram-account-handle.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';

const INSTAGRAM_CALLBACK_TIMEOUT_SECONDS = 10;

const INSTAGRAM_CALLBACK_DEADLINE_MARGIN_MILLISECONDS = 1000;

// Unipile refuses a number already linked and names the existing account in the detail
const getAlreadyLinkedInstagramAccountOrThrow = async ({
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
      'This Instagram account is already connected in another workspace. Disconnect it there to connect it here.',
    );
  }

  // Only this workspace's claim proves the already linked account is ours to reconnect
  if (claimingWorkspaceId === workspaceId) {
    const account = await getUnipileAccount(errorDetail);

    if (account.provider === 'instagram') {
      return account;
    }
  }

  throw new Error(`${errorTitle}: ${errorDetail}`);
};

const getRedirectedInstagramAccountOrThrow = async ({
  accountId,
  workspaceId,
}: {
  accountId: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  if (!isNonEmptyString(accountId)) {
    throw new Error('Instagram linking returned no account');
  }

  const account = await getUnipileAccount(accountId);

  if (account.provider !== 'instagram') {
    throw new Error(`Unipile account ${accountId} is not an Instagram account`);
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

const getLinkedInstagramAccountOrThrow = async ({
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
    return getAlreadyLinkedInstagramAccountOrThrow({
      errorTitle,
      errorDetail,
      workspaceId,
    });
  }

  return getRedirectedInstagramAccountOrThrow({ accountId, workspaceId });
};

export const instagramCallbackHandler = async (
  { queryStringParameters }: ConnectionCallbackPayload,
  { workspaceId }: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<ConnectionCallbackResult> => {
  const deadlineAtMs =
    Date.now() +
    INSTAGRAM_CALLBACK_TIMEOUT_SECONDS * 1000 -
    INSTAGRAM_CALLBACK_DEADLINE_MARGIN_MILLISECONDS;
  const {
    account_id: accountId,
    error_title: errorTitle,
    error_detail: errorDetail,
  } = queryStringParameters;

  const account = await getLinkedInstagramAccountOrThrow({
    accountId,
    errorTitle,
    errorDetail,
    workspaceId,
  });

  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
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
    (isDefined(profile) ? getInstagramProfileHandle(profile) : undefined) ??
    getInstagramAccountHandle(account);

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
      'This Instagram account shows no profile username, so Twenty cannot link its conversations to people.',
    );
  }

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });
  await recordInstagramUnipileAccountLinkedAt(account.id);

  return {
    externalAccountId: account.id,
    handle,
    name:
      (isDefined(profile)
        ? toInstagramName(getInstagramUserName(profile))
        : undefined) ?? formatInstagramHandle(handle),
  };
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_CALLBACK_UNIVERSAL_IDENTIFIER,
  name: 'instagram-callback',
  description:
    'Confirms the Instagram account Unipile redirected back with once the member signed in. Reuses an account already connected in this workspace to reconnect it, and refuses one connected in another workspace.',
  timeoutSeconds: INSTAGRAM_CALLBACK_TIMEOUT_SECONDS,
  handler: instagramCallbackHandler,
});
