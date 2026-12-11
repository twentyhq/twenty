import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';
import {
  type ConnectionCallbackPayload,
  type ConnectionCallbackResult,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { WHATSAPP_CALLBACK_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS } from 'src/unipile/constants/unipile-hosted-auth-link-ttl-milliseconds.constant';
import { getWhatsappAccountOwnerName } from 'src/logic-functions/utils/get-whatsapp-account-owner-name.util';
import { getWhatsappAccountPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-account-phone-handle.util';
import { type UnipileAccount } from 'src/unipile/types/unipile-account.type';
import { getOrCreateUnipileWorkspaceScopeId } from 'src/unipile/utils/get-or-create-unipile-workspace-scope-id.util';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';
import { isUnipileAccountClaimedByWorkspace } from 'src/unipile/utils/is-unipile-account-claimed-by-workspace.util';
import { isUnipileAccountClaimedByAnotherWorkspace } from 'src/unipile/utils/is-unipile-account-claimed-by-another-workspace.util';
import { setUnipileAccountWorkspaceId } from 'src/unipile/utils/set-unipile-account-workspace-id.util';

const WHATSAPP_CALLBACK_TIMEOUT_SECONDS = 10;

const WHATSAPP_CALLBACK_DEADLINE_MARGIN_MILLISECONDS = 1000;

// Rescanning a number already connected in this workspace is how a member reconnects it
const findAlreadyLinkedWhatsappAccount = async ({
  accountId,
  workspaceId,
}: {
  accountId: string;
  workspaceId: string;
}): Promise<UnipileAccount | undefined> => {
  // Without a Service key accounts have no Scope, so only this workspace's claim proves ownership
  if (!(await isUnipileAccountClaimedByWorkspace({ accountId, workspaceId }))) {
    return undefined;
  }

  const account = await getUnipileAccount(accountId).catch(() => undefined);

  if (account?.provider !== 'whatsapp') {
    return undefined;
  }

  const workspaceScopeId =
    await getOrCreateUnipileWorkspaceScopeId(workspaceId);

  return (account.account_scope_id ?? undefined) === workspaceScopeId
    ? account
    : undefined;
};

const getAlreadyLinkedWhatsappAccountOrThrow = async ({
  errorTitle,
  errorDetail,
  workspaceId,
}: {
  errorTitle: string;
  errorDetail: string | undefined;
  workspaceId: string;
}): Promise<UnipileAccount> => {
  const alreadyLinkedAccount = isNonEmptyString(errorDetail)
    ? await findAlreadyLinkedWhatsappAccount({
        accountId: errorDetail,
        workspaceId,
      })
    : undefined;

  if (isDefined(alreadyLinkedAccount)) {
    return alreadyLinkedAccount;
  }

  throw new Error(
    isNonEmptyString(errorDetail)
      ? `${errorTitle}: ${errorDetail}`
      : errorTitle,
  );
};

const getNewlyLinkedWhatsappAccountOrThrow = async (
  accountId: string | undefined,
): Promise<UnipileAccount> => {
  if (!isNonEmptyString(accountId)) {
    throw new Error('WhatsApp linking returned no account');
  }

  const account = await getUnipileAccount(accountId);

  if (account.provider !== 'whatsapp') {
    throw new Error(`Unipile account ${accountId} is not a WhatsApp account`);
  }

  if (
    Date.now() - new Date(account.created_at).getTime() >
    UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS
  ) {
    throw new Error(
      `Unipile account ${accountId} was not created by this QR code`,
    );
  }

  return account;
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

  // Unipile refuses a number already linked and names the existing account in the detail
  if (
    isNonEmptyString(errorDetail) &&
    (await isUnipileAccountClaimedByAnotherWorkspace({
      accountId: errorDetail,
      workspaceId,
    }))
  ) {
    throw new Error(
      'This WhatsApp account is already connected in another workspace. Disconnect it there to connect it here.',
    );
  }

  const account = isNonEmptyString(errorTitle)
    ? await getAlreadyLinkedWhatsappAccountOrThrow({
        errorTitle,
        errorDetail,
        workspaceId,
      })
    : await getNewlyLinkedWhatsappAccountOrThrow(accountId);

  await setUnipileAccountWorkspaceId({ accountId: account.id, workspaceId });

  const handle =
    getWhatsappAccountPhoneHandle(account) ?? account.name ?? account.user_id;

  return {
    externalAccountId: account.id,
    handle,
    name:
      (await getWhatsappAccountOwnerName({ account, deadlineAtMs })) ?? handle,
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
