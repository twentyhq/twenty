import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_COMMENT_ON_LATEST_POST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinLatestPost } from 'src/logic-functions/utils/get-linkedin-latest-post.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { addUnipilePostComment } from 'src/unipile/utils/add-unipile-post-comment.util';

type LinkedinCommentOnLatestPostActionInput = {
  connectedAccountId?: unknown;
  recipientProfileUrl?: unknown;
  commentText?: unknown;
};

type LinkedinCommentOnLatestPostActionResult = {
  status: 'commented' | 'noPost';
  commentId: string | null;
  postId: string | null;
  postUrl: string | null;
};

export const linkedinCommentOnLatestPostActionHandler = async (
  {
    connectedAccountId,
    recipientProfileUrl,
    commentText,
  }: LinkedinCommentOnLatestPostActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinCommentOnLatestPostActionResult> => {
  const text = isString(commentText) ? commentText.trim() : '';

  if (!isNonEmptyString(text)) {
    throw new Error('commentText is required.');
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
    return { status: 'noPost', commentId: null, postId: null, postUrl: null };
  }

  if (!post.permissions.can_post_comments) {
    throw new Error(
      'Comments are turned off on the latest post of this profile.',
    );
  }

  const commentId = await addUnipilePostComment({
    accountId: unipileAccountId,
    postId: post.id,
    text,
  });

  return {
    status: 'commented',
    commentId,
    postId: post.id,
    postUrl: post.share_url,
  };
};

export default defineLogicFunction({
  universalIdentifier:
    LINKEDIN_COMMENT_ON_LATEST_POST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-comment-on-latest-post-action',
  description:
    'Comments on the latest post of a LinkedIn profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Comment on Latest LinkedIn Post',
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
          commentText: { type: 'string', label: 'Comment', multiline: true },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          status: { type: 'string' },
          commentId: { type: 'string' },
          postId: { type: 'string' },
          postUrl: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinCommentOnLatestPostActionHandler,
});
