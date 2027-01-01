import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/whatsapp-owner-name-request-timeout-milliseconds.constant';
import { recordWhatsappUnipileAccountLinkedAt } from 'src/logic-functions/utils/whatsapp-unipile-account-linked-at-kv.util';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { getWhatsappAccountPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-account-phone-handle.util';
import { getWhatsappPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { getWhatsappUserName } from 'src/logic-functions/utils/get-whatsapp-user-name.util';
import { toWhatsappName } from 'src/logic-functions/utils/to-whatsapp-name.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { deleteUnipileAccountOrThrow } from 'src/unipile/utils/delete-unipile-account-or-throw.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';

const WHATSAPP_CALLBACK_TIMEOUT_SECONDS = 10;

const WHATSAPP_CALLBACK_DEADLINE_MARGIN_MILLISECONDS = 1000;

// Unipile refuses a number already linked and names the existing account in the detail
const getAlreadyLinkedWhatsappAccountOrThrow = async ({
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
      'This WhatsApp account is already connected in another workspace. Disconnect it there to connect it here.',
    );
  }

  // Only this workspace's claim proves the already linked account is ours to reconnect
  if (claimingWorkspaceId === workspaceId) {
    const account = await getUnipileAccount(errorDetail);

    if (account.provider === 'whatsapp') {
      return account;
    }
  }

  throw new Error(`${errorTitle}: ${errorDetail}`);
};

const getRedirectedWhatsappAccountOrThrow = async ({
  accountId,
  workspaceId,
}: {
  accountId: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  if (!isNonEmptyString(accountId)) {
    throw new Error('WhatsApp linking returned no account');
  }

  const account = await getUnipileAccount(accountId);

  if (account.provider !== 'whatsapp') {
    throw new Error(`Unipile account ${accountId} is not a WhatsApp account`);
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

const getLinkedWhatsappAccountOrThrow = async ({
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
    return getAlreadyLinkedWhatsappAccountOrThrow({
      errorTitle,
      errorDetail,
      workspaceId,
    });
  }

  return getRedirectedWhatsappAccountOrThrow({ accountId, workspaceId });
};

export const whatsappCallbackHandler = async (
  { queryStringParameters }: ConnectionCallbackPayload,
  { workspaceId }: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<ConnectionCallbackResult> => {
  const deadlineAtMs =
    Date.now() +
    WHATSAPP_CALLBACK_TIMEOUT_SECONDS * 1000 -
    WHATSAPP_CALLBACK_DEADLINE_MARGIN_MILLISECONDS;
  const {
    account_id: accountId,
    error_title: errorTitle,
    error_detail: errorDetail,
  } = queryStringParameters;

  const account = await getLinkedWhatsappAccountOrThrow({
    accountId,
    errorTitle,
    errorDetail,
    workspaceId,
  });

  const accountHandle = getWhatsappAccountPhoneHandle(account);
  const accountName = toWhatsappName(account.name);
  const profileDeadlineAtMs = Math.min(
    deadlineAtMs,
    Date.now() + WHATSAPP_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS,
  );
  // The profile only fills in what the account lacks: a failed, slow or rate limited read falls back to the account
  const profile =
    (!isDefined(accountHandle) || !isDefined(accountName)) &&
    profileDeadlineAtMs > Date.now()
      ? await getUnipileUser({
          accountId: account.id,
          userId: 'me',
          deadlineAtMs: profileDeadlineAtMs,
        }).catch(() => undefined)
      : undefined;
  const handle =
    accountHandle ??
    (isDefined(profile) ? getWhatsappPhoneHandle(profile) : undefined);

  // onConnect needs the phone number to create the message channel, so refuse before the connection is created
  if (!isDefined(handle)) {
    // An account this workspace already claimed belongs to a connection
    if (
      !isNonEmptyString(errorTitle) &&
      !isNonEmptyString(await getUnipileAccountClaimingWorkspaceId(account.id))
    ) {
      await deleteUnipileAccountOrThrow(account.id).catch(() => undefined);
    }

    throw new Error(
      'This WhatsApp account shows no phone number, so Twenty cannot link its conversations to people.',
    );
  }

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });
  await recordWhatsappUnipileAccountLinkedAt(account.id);

  return {
    externalAccountId: account.id,
    handle,
    name:
      accountName ??
      (isDefined(profile)
        ? toWhatsappName(getWhatsappUserName(profile))
        : undefined) ??
      handle,
  };
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_CALLBACK_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-callback',
  description:
    'Confirms the WhatsApp account Unipile redirected back with once the QR code was scanned. Reuses a number already connected in this workspace to reconnect it, and refuses one connected in another workspace.',
  timeoutSeconds: WHATSAPP_CALLBACK_TIMEOUT_SECONDS,
  handler: whatsappCallbackHandler,
});
