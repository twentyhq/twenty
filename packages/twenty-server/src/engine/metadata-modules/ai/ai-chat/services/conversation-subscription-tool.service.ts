import { Injectable } from '@nestjs/common';

import { type ToolSet } from 'ai';
import { CONVERSATION_TRIGGER_LIMITS } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextApplication } from 'src/engine/core-modules/auth/utils/get-auth-context-application.util';
import { buildToolExecutionFailure } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import {
  LIST_SUBSCRIPTIONS_TOOL_NAME,
  SUBSCRIBE_TOOL_NAME,
  UNSUBSCRIBE_TOOL_NAME,
} from 'src/engine/metadata-modules/ai/ai-chat/constants/conversation-subscription-tool-names.constant';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { type ConversationTriggerSchedule } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-schedule.type';

const MINUTE_IN_MS = 60 * 1000;
const DAY_IN_MS = 24 * 60 * MINUTE_IN_MS;
const MAX_DELAY_IN_MINUTES = 365 * 24 * 60;
const MAX_LIFETIME_IN_DAYS =
  CONVERSATION_TRIGGER_LIMITS.MAX_LIFETIME_MS / DAY_IN_MS;

const subscribeInputSchema = z.object({
  instructions: z
    .string()
    .min(1)
    .max(CONVERSATION_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH)
    .describe(
      'What to do when it fires, written to yourself and complete on its own.',
    ),
  schedule: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('delay'),
      delayInMinutes: z.number().int().positive().max(MAX_DELAY_IN_MINUTES),
    }),
    z.object({
      type: z.literal('date'),
      at: z.iso
        .datetime({ offset: true })
        .describe('ISO date and time with its offset.'),
    }),
    z.object({
      type: z.literal('repeat'),
      cronPattern: z
        .string()
        .describe(
          'Cron pattern in UTC, at most once an hour. Convert from the time zone of the member.',
        ),
      expiresInDays: z
        .number()
        .int()
        .positive()
        .max(MAX_LIFETIME_IN_DAYS)
        .optional()
        .describe(
          `When it stops on its own. Defaults to ${MAX_LIFETIME_IN_DAYS} days, the longest allowed.`,
        ),
    }),
  ]),
});

const unsubscribeInputSchema = z.object({
  subscriptionId: z.uuid().describe('An id from list_subscriptions.'),
});

const toSchedule = ({
  schedule,
}: z.infer<typeof subscribeInputSchema>): ConversationTriggerSchedule => {
  if (schedule.type === 'repeat') {
    return {
      type: 'CRON',
      settings: { pattern: schedule.cronPattern },
      expiresAt: new Date(
        Date.now() +
          (schedule.expiresInDays ?? MAX_LIFETIME_IN_DAYS) * DAY_IN_MS,
      ),
    };
  }

  const at =
    schedule.type === 'delay'
      ? new Date(Date.now() + schedule.delayInMinutes * MINUTE_IN_MS)
      : new Date(schedule.at);

  return { type: 'ONCE', settings: { at: at.toISOString() }, expiresAt: null };
};

const describeSubscription = ({
  id,
  type,
  settings,
  targetSettings,
  expiresAt,
}: FlatTrigger) => ({
  id,
  type,
  settings,
  instructions: targetSettings?.instructions,
  expiresAt,
});

@Injectable()
export class ConversationSubscriptionToolService {
  constructor(
    private readonly conversationTriggerService: ConversationTriggerService,
  ) {}

  createTools({
    workspaceId,
    threadId,
    authContext,
  }: {
    workspaceId: string;
    threadId: string;
    authContext: UserWorkspaceAuthContext;
  }) {
    const findOwnSubscriptions = async () =>
      (
        await this.conversationTriggerService.findConversationTriggers({
          workspaceId,
          inboxThreadId: threadId,
        })
      ).filter(
        ({ createdByUserWorkspaceId }) =>
          createdByUserWorkspaceId === authContext.userWorkspaceId,
      );

    const reportFailure = async (
      toolName: string,
      execute: () => Promise<ToolOutput>,
    ): Promise<ToolOutput> => {
      try {
        return await execute();
      } catch (error) {
        return buildToolExecutionFailure({ error, toolName }).output;
      }
    };

    return {
      [SUBSCRIBE_TOOL_NAME]: {
        description:
          'Have this conversation receive a message once, after a delay or at a date, or repeatedly on a schedule. ' +
          'You answer that message as a new turn. This does not pause you.',
        inputSchema: subscribeInputSchema,
        execute: (input: z.infer<typeof subscribeInputSchema>) =>
          reportFailure(SUBSCRIBE_TOOL_NAME, async () => {
            const schedule = toSchedule(input);
            const subscription =
              await this.conversationTriggerService.createConversationTrigger({
                workspaceId,
                inboxThreadId: threadId,
                schedule,
                instructions: input.instructions,
                applicationId:
                  getAuthContextApplication(authContext)?.id ?? null,
                authContext,
              });

            return {
              success: true,
              message: 'Subscribed',
              result: describeSubscription(subscription),
            };
          }),
      },
      [LIST_SUBSCRIPTIONS_TOOL_NAME]: {
        description:
          'List what the member you are answering subscribed this conversation to.',
        inputSchema: z.object({}),
        execute: () =>
          reportFailure(LIST_SUBSCRIPTIONS_TOOL_NAME, async () => {
            const subscriptions = await findOwnSubscriptions();

            return {
              success: true,
              message: `${subscriptions.length} active subscription(s)`,
              result: subscriptions.map(describeSubscription),
            };
          }),
      },
      [UNSUBSCRIBE_TOOL_NAME]: {
        description: 'Remove a subscription of this conversation.',
        inputSchema: unsubscribeInputSchema,
        execute: ({ subscriptionId }: z.infer<typeof unsubscribeInputSchema>) =>
          reportFailure(UNSUBSCRIBE_TOOL_NAME, async () => {
            const subscription = (await findOwnSubscriptions()).find(
              ({ id }) => id === subscriptionId,
            );

            if (!isDefined(subscription)) {
              return {
                success: false,
                message: 'No such subscription in this conversation',
              };
            }

            await this.conversationTriggerService.deleteConversationTriggers({
              workspaceId,
              flatTriggers: [subscription],
              authContext,
            });

            return { success: true, message: 'Unsubscribed' };
          }),
      },
    } satisfies ToolSet;
  }
}
