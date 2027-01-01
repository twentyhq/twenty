import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/constants/unipile';
import { getTelegramAccountIdentity } from 'src/logic-functions/utils/get-telegram-account-identity.util';
import { recordTelegramUnipileAccountLinkedAt } from 'src/logic-functions/utils/telegram-unipile-account-linked-at-kv.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';

const TELEGRAM_CALLBACK_TIMEOUT_SECONDS = 10;

const TELEGRAM_CALLBACK_DEADLINE_MARGIN_MILLISECONDS = 1000;

// Unipile refuses a number already linked and names the existing account in the detail
const getAlreadyLinkedTelegramAccountOrThrow = async ({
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
      'This Telegram account is already connected in another workspace. Disconnect it there to connect it here.',
    );
  }

  // Only this workspace's claim proves the already linked account is ours to reconnect
  if (claimingWorkspaceId === workspaceId) {
    const account = await getUnipileAccount(errorDetail);

    if (account.provider === 'telegram') {
      return account;
    }
  }

  throw new Error(`${errorTitle}: ${errorDetail}`);
};

const getRedirectedTelegramAccountOrThrow = async ({
  accountId,
  workspaceId,
}: {
  accountId: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  if (!isNonEmptyString(accountId)) {
    throw new Error('Telegram linking returned no account');
  }

  const account = await getUnipileAccount(accountId);

  if (account.provider !== 'telegram') {
    throw new Error(`Unipile account ${accountId} is not a Telegram account`);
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
      `Unipile account ${accountId} was not created by this QR code`,
    );
  }

  return account;
};

const getLinkedTelegramAccountOrThrow = async ({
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
    return getAlreadyLinkedTelegramAccountOrThrow({
      errorTitle,
      errorDetail,
      workspaceId,
    });
  }

  return getRedirectedTelegramAccountOrThrow({ accountId, workspaceId });
};

export const telegramCallbackHandler = async (
  { queryStringParameters }: ConnectionCallbackPayload,
  { workspaceId }: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<ConnectionCallbackResult> => {
  const deadlineAtMs =
    Date.now() +
    TELEGRAM_CALLBACK_TIMEOUT_SECONDS * 1000 -
    TELEGRAM_CALLBACK_DEADLINE_MARGIN_MILLISECONDS;
  const {
    account_id: accountId,
    error_title: errorTitle,
    error_detail: errorDetail,
  } = queryStringParameters;

  const account = await getLinkedTelegramAccountOrThrow({
    accountId,
    errorTitle,
    errorDetail,
    workspaceId,
  });

  const identity = await getTelegramAccountIdentity({ account, deadlineAtMs });

  // onConnect needs the handle to create the message channel, so refuse before the connection is created
  if (!isDefined(identity)) {
    // An account this workspace already claimed belongs to a connection
    if (
      !isNonEmptyString(errorTitle) &&
      !isNonEmptyString(await getUnipileAccountClaimingWorkspaceId(account.id))
    ) {
      await deleteUnipileAccountOrThrow(account.id).catch(() => undefined);
    }

    throw new Error(
      'This Telegram account shows no username or user id, so Twenty cannot link its conversations to people.',
    );
  }

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });
  await recordTelegramUnipileAccountLinkedAt(account.id);

  return { externalAccountId: account.id, ...identity };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_CALLBACK_UNIVERSAL_IDENTIFIER,
  name: 'telegram-callback',
  description:
    'Confirms the Telegram account Unipile redirected back with once the QR code was scanned. Reuses an account already connected in this workspace to reconnect it, and refuses one connected in another workspace.',
  timeoutSeconds: TELEGRAM_CALLBACK_TIMEOUT_SECONDS,
  handler: telegramCallbackHandler,
});
