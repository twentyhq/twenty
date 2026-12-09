import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_REACT_TO_LATEST_POST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinLatestPost } from 'src/logic-functions/utils/get-linkedin-latest-post.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { addUnipilePostReaction } from 'src/unipile/utils/add-unipile-post-reaction.util';

const LINKEDIN_REACTIONS = [
  'like',
  'celebrate',
  'support',
  'love',
  'insightful',
  'funny',
];

type LinkedinReactToLatestPostActionInput = {
  connectedAccountId?: unknown;
  recipientProfileUrl?: unknown;
  reaction?: unknown;
};

type LinkedinReactToLatestPostActionResult = {
  status: 'reacted' | 'alreadyReacted' | 'noPost';
  postId: string | null;
  postUrl: string | null;
};

export const linkedinReactToLatestPostActionHandler = async (
  {
    connectedAccountId,
    recipientProfileUrl,
    reaction,
  }: LinkedinReactToLatestPostActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinReactToLatestPostActionResult> => {
  const trimmedReaction = isString(reaction) ? reaction.trim() : undefined;
  const chosenReaction = isNonEmptyString(trimmedReaction)
    ? trimmedReaction
    : 'like';

  if (!LINKEDIN_REACTIONS.includes(chosenReaction)) {
    throw new Error(
      `"${chosenReaction}" is not a LinkedIn reaction. Use one of: ${LINKEDIN_REACTIONS.join(', ')}.`,
    );
  }

  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    context,
  });

  const post = await getLinkedinLatestPost({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  if (!isDefined(post)) {
    return { status: 'noPost', postId: null, postUrl: null };
  }

  if (post.user_reacted !== false) {
    return {
      status: 'alreadyReacted',
      postId: post.id,
      postUrl: post.share_url,
    };
  }

  await addUnipilePostReaction({
    accountId: unipileAccountId,
    postId: post.id,
    reaction: `linkedin_${chosenReaction}`,
  });

  return { status: 'reacted', postId: post.id, postUrl: post.share_url };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_REACT_TO_LATEST_POST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-react-to-latest-post-action',
  description:
    'Reacts to the latest post of a LinkedIn profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'React to Latest LinkedIn Post',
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
          reaction: {
            type: 'string',
            label: 'Reaction',
            enum: LINKEDIN_REACTIONS,
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          status: { type: 'string' },
          postId: { type: 'string' },
          postUrl: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinReactToLatestPostActionHandler,
});
