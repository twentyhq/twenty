import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-attachment-deadline-margin-milliseconds.constant';
import { LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { listLinkedinSalesListOptions } from 'src/logic-functions/utils/list-linkedin-sales-list-options.util';

const LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_TIMEOUT_SECONDS = 30;

export const linkedinListSalesNavigatorAccountListOptionsHandler = (
  { connectedAccountId }: { connectedAccountId?: unknown },
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) =>
  listLinkedinSalesListOptions({
    connectedAccountId,
    context,
    kind: 'account',
    deadlineAtMs:
      Date.now() +
      LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_TIMEOUT_SECONDS *
        1000 -
      LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
  });

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-list-sales-navigator-account-list-options',
  description:
    'Lists the Sales Navigator account lists of the requesting member’s LinkedIn account, for workflow input options.',
  timeoutSeconds:
    LINKEDIN_LIST_SALES_NAVIGATOR_ACCOUNT_LIST_OPTIONS_TIMEOUT_SECONDS,
  handler: linkedinListSalesNavigatorAccountListOptionsHandler,
});
