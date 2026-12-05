import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ACTION_INPUT_PROPERTIES } from 'src/constants/linkedin-action-input-properties.constant';
import { LINKEDIN_LAST_POSTS_SCAN_COUNT } from 'src/constants/linkedin-last-posts-scan-count.constant';
import { LINKEDIN_POST_REACTIONS } from 'src/constants/linkedin-post-reactions.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_LIKE_LAST_POST_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { runLinkedinProfileAction } from 'src/logic-functions/utils/run-linkedin-profile-action.util';
import { addUnipilePostReaction } from 'src/unipile/utils/add-unipile-post-reaction.util';
import { listUnipileUserPosts } from 'src/unipile/utils/list-unipile-user-posts.util';

type LinkedinLikeLastPostActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
  reaction?: unknown;
};

const linkedinLikeLastPostActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    ...LINKEDIN_ACTION_INPUT_PROPERTIES,
    reaction: {
      type: 'string',
      label: 'Reaction',
      enum: [...LINKEDIN_POST_REACTIONS],
      description: 'Optional. The reaction to add, `linkedin_like` by default.',
    },
  },
  required: ['recipientProfileUrl'],
  additionalProperties: false,
};

export const linkedinLikeLastPostActionHandler = (
  { sender, recipientProfileUrl, reaction }: LinkedinLikeLastPostActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
) =>
  runLinkedinProfileAction({
    sender,
    recipientProfileUrl,
    context,
    action: async ({ unipileAccountId, profile }) => {
      const posts = await listUnipileUserPosts({
        accountId: unipileAccountId,
        userId: profile.id,
        limit: LINKEDIN_LAST_POSTS_SCAN_COUNT,
      });
      const post = posts.find(({ permissions }) => permissions.can_react);

      if (!isDefined(post) || post.user_reacted !== false) {
        return { liked: false, postUrl: post?.share_url };
      }

      await addUnipilePostReaction({
        accountId: unipileAccountId,
        postId: post.id,
        reaction:
          LINKEDIN_POST_REACTIONS.find((value) => value === reaction) ??
          'linkedin_like',
      });

      return { liked: true, postUrl: post.share_url };
    },
  });

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_LIKE_LAST_POST_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-like-last-post-action',
  description:
    'Reacts to the latest post of a LinkedIn profile. Does nothing when the person has no recent post or it already has a reaction from the sender.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Like Last LinkedIn Post',
    icon: 'IconBrandLinkedin',
    inputSchema: jsonSchemaToInputSchema(linkedinLikeLastPostActionInputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
          liked: { type: 'boolean' },
          postUrl: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinLikeLastPostActionHandler,
});
