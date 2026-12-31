import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SALES_NAVIGATOR_LEAD_LIST_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sales-navigator-lead-list-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SAVE_SALES_NAVIGATOR_LEAD_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { getLinkedinSalesListIdOrThrow } from 'src/logic-functions/utils/get-linkedin-sales-list-id-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { saveUnipileSalesLead } from 'src/unipile/utils/save-unipile-sales-lead.util';

type LinkedinSaveSalesNavigatorLeadActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  listId?: unknown;
  recipientProfileUrl?: unknown;
};

export const linkedinSaveSalesNavigatorLeadActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    listId,
    recipientProfileUrl,
  }: LinkedinSaveSalesNavigatorLeadActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ saved: true }> => {
  const salesListId = getLinkedinSalesListIdOrThrow(listId);
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const { providerId } = await getLinkedinActionRecipientOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  await saveUnipileSalesLead({
    accountId: unipileAccountId,
    listId: salesListId,
    userId: providerId,
  });

  return { saved: true };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_SAVE_SALES_NAVIGATOR_LEAD_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-save-sales-navigator-lead-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Saves a LinkedIn profile to a Sales Navigator lead list of a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        listId: {
          type: 'string',
          description: 'Id of the Sales Navigator lead list.',
        },
        recipientProfileUrl: LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY,
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['listId', 'recipientProfileUrl'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Save to Sales Navigator Lead List',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          listId: LINKEDIN_SALES_NAVIGATOR_LEAD_LIST_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Person (eg: john-ternus)',
          },
        },
      },
    ],
    outputSchema: [
      { type: 'object', properties: { saved: { type: 'boolean' } } },
    ],
  },
  handler: linkedinSaveSalesNavigatorLeadActionHandler,
});
