import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_COMPANY_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-company-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SALES_NAVIGATOR_ACCOUNT_LIST_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sales-navigator-account-list-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SAVE_SALES_NAVIGATOR_ACCOUNT_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionCompanyOrThrow } from 'src/logic-functions/utils/get-linkedin-action-company-or-throw.util';
import { getLinkedinSalesListIdOrThrow } from 'src/logic-functions/utils/get-linkedin-sales-list-id-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { saveUnipileSalesAccount } from 'src/unipile/utils/save-unipile-sales-account.util';

type LinkedinSaveSalesNavigatorAccountActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  listId?: unknown;
  companyProfileUrl?: unknown;
};

export const linkedinSaveSalesNavigatorAccountActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    listId,
    companyProfileUrl,
  }: LinkedinSaveSalesNavigatorAccountActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ saved: true }> => {
  const salesListId = getLinkedinSalesListIdOrThrow(listId);
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const company = await getLinkedinActionCompanyOrThrow({
    companyProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  await saveUnipileSalesAccount({
    accountId: unipileAccountId,
    listId: salesListId,
    companyId: company.id,
  });

  return { saved: true };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_SAVE_SALES_NAVIGATOR_ACCOUNT_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-save-sales-navigator-account-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Saves a LinkedIn company page to a Sales Navigator account list of a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        listId: {
          type: 'string',
          description: 'Id of the Sales Navigator account list.',
        },
        companyProfileUrl: LINKEDIN_COMPANY_TOOL_INPUT_SCHEMA_PROPERTY,
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['listId', 'companyProfileUrl'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Save to Sales Navigator Account List',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          listId: LINKEDIN_SALES_NAVIGATOR_ACCOUNT_LIST_INPUT_SCHEMA_PROPERTY,
          companyProfileUrl: {
            type: 'string',
            label: 'Company (eg: twentyhq)',
          },
        },
      },
    ],
    outputSchema: [
      { type: 'object', properties: { saved: { type: 'boolean' } } },
    ],
  },
  handler: linkedinSaveSalesNavigatorAccountActionHandler,
});
