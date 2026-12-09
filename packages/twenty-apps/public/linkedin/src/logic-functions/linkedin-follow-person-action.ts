import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_FOLLOW_PERSON_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { followUnipileUser } from 'src/unipile/utils/follow-unipile-user.util';
import { isUnipileUserFollowed } from 'src/unipile/utils/is-unipile-user-followed.util';
import { UnipileRequestError } from 'src/unipile/utils/request-unipile.util';

const NON_FOLLOW_STATE_ERROR_STATUSES = [401, 403, 429];

const isAlreadyFollowedCandidate = (error: unknown): boolean =>
  error instanceof UnipileRequestError &&
  isDefined(error.status) &&
  error.status >= 400 &&
  error.status < 500 &&
  !NON_FOLLOW_STATE_ERROR_STATUSES.includes(error.status);

type LinkedinFollowPersonActionInput = {
  connectedAccountId?: unknown;
  recipientProfileUrl?: unknown;
};

export const linkedinFollowPersonActionHandler = async (
  { connectedAccountId, recipientProfileUrl }: LinkedinFollowPersonActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ status: 'followed' | 'requested' | 'alreadyFollowing' }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    context,
  });

  const { providerId } = await getLinkedinActionRecipientOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  try {
    const status = await followUnipileUser({
      accountId: unipileAccountId,
      userId: providerId,
    });

    return { status };
  } catch (error) {
    // Unipile rejects following an already followed user: confirm it from the following list so re-runs succeed
    if (
      isAlreadyFollowedCandidate(error) &&
      (await isUnipileUserFollowed({
        accountId: unipileAccountId,
        userId: providerId,
        deadlineAtMs,
      }))
    ) {
      return { status: 'alreadyFollowing' };
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_FOLLOW_PERSON_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-follow-person-action',
  description: 'Follows a LinkedIn profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Follow LinkedIn Person',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Person (eg: john-ternus)',
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          status: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinFollowPersonActionHandler,
});
