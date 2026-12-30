import { Injectable } from '@nestjs/common';

import { type ToolSet } from 'ai';
import { CONVERSATION_TRIGGER_LIMITS } from 'twenty-shared/application';
import { z } from 'zod';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getAuthContextApplication } from 'src/engine/core-modules/auth/utils/get-auth-context-application.util';
import { buildToolExecutionFailure } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import {
  LIST_APP_EVENTS_TOOL_NAME,
  LIST_SUBSCRIPTIONS_TOOL_NAME,
  SUBSCRIBE_TOOL_NAME,
  UNSUBSCRIBE_TOOL_NAME,
} from 'src/engine/metadata-modules/ai/ai-chat/constants/conversation-subscription-tool-names.constant';
import { fromFlatTriggerToChatFollowUpDto } from 'src/engine/metadata-modules/ai/ai-chat/utils/from-flat-trigger-to-chat-follow-up-dto.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { findTriggerAppEventFilter } from 'src/engine/metadata-modules/flat-trigger/utils/find-trigger-app-event-filter.util';
import { findTriggerRecordEventFilter } from 'src/engine/metadata-modules/flat-trigger/utils/find-trigger-record-event-filter.util';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { FollowableAppEventService } from 'src/engine/metadata-modules/trigger/services/followable-app-event.service';
import { type ConversationTriggerSchedule } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-schedule.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MINUTE_IN_MS = 60 * 1000;
const DAY_IN_MS = 24 * 60 * MINUTE_IN_MS;
const MAX_DELAY_IN_MINUTES = 365 * 24 * 60;
const MAX_LIFETIME_IN_DAYS =
  CONVERSATION_TRIGGER_LIMITS.MAX_LIFETIME_MS / DAY_IN_MS;

const expiresInDaysSchema = z
  .number()
  .int()
  .positive()
  .max(MAX_LIFETIME_IN_DAYS)
  .optional()
  .describe(
    `When it stops on its own. Defaults to ${MAX_LIFETIME_IN_DAYS} days, the longest allowed.`,
  );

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
      expiresInDays: expiresInDaysSchema,
    }),
    z.object({
      type: z.literal('recordEvent'),
      objectName: z
        .string()
        .describe('Singular name of the object, e.g. "opportunity".'),
      action: z.enum(['created', 'updated', 'deleted']),
      updatedFields: z
        .array(z.string())
        .optional()
        .describe(
          'Only for the updated action: fire only when one of these fields changed.',
        ),
      condition: z
        .string()
        .optional()
        .describe(
          "Fire only when this is true of the record, in the syntax of validation rules: id == '<record id>' follows one record, stage == 'WON' and previous.stage != 'WON' a change of value.",
        ),
      expiresInDays: expiresInDaysSchema,
    }),
    z.object({
      type: z.literal('appEvent'),
      eventUniversalIdentifier: z
        .uuid()
        .describe('A universalIdentifier from list_app_events.'),
      connectedAccountId: z
        .uuid()
        .optional()
        .describe(
          'The account to follow, among the connectedAccounts of the event. Required when it has them: ask the member when several fit.',
        ),
      condition: z
        .string()
        .optional()
        .describe(
          "Fire only when this is true of the event, in the syntax of validation rules: event.properties.<name> == '<value>'.",
        ),
      expiresInDays: expiresInDaysSchema,
    }),
  ]),
});

const unsubscribeInputSchema = z.object({
  subscriptionId: z.uuid().describe('An id from list_subscriptions.'),
});

const toExpirationDate = (expiresInDays = MAX_LIFETIME_IN_DAYS) =>
  new Date(Date.now() + expiresInDays * DAY_IN_MS);

const toSchedule = ({
  schedule,
}: z.infer<typeof subscribeInputSchema>): ConversationTriggerSchedule => {
  if (schedule.type === 'repeat') {
    return {
      type: 'CRON',
      settings: { pattern: schedule.cronPattern },
      expiresAt: toExpirationDate(schedule.expiresInDays),
    };
  }

  if (schedule.type === 'recordEvent') {
    const { objectName, action, updatedFields, condition } = schedule;

    return {
      type: 'DATABASE_EVENT',
      settings: { objectName, action, updatedFields, condition },
      expiresAt: toExpirationDate(schedule.expiresInDays),
    };
  }

  if (schedule.type === 'appEvent') {
    const { eventUniversalIdentifier, connectedAccountId, condition } =
      schedule;

    return {
      type: 'APP_EVENT',
      settings: { eventUniversalIdentifier, connectedAccountId, condition },
      expiresAt: toExpirationDate(schedule.expiresInDays),
    };
  }

  const at =
    schedule.type === 'delay'
      ? new Date(Date.now() + schedule.delayInMinutes * MINUTE_IN_MS)
      : new Date(schedule.at);

  return { type: 'ONCE', settings: { at: at.toISOString() }, expiresAt: null };
};

@Injectable()
export class ConversationSubscriptionToolService {
  constructor(
    private readonly conversationTriggerService: ConversationTriggerService,
    private readonly followableAppEventService: FollowableAppEventService,
    private readonly workspaceCacheService: WorkspaceCacheService,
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
    const ownSubscriptionsScope = {
      workspaceId,
      inboxThreadId: threadId,
      userWorkspaceId: authContext.userWorkspaceId,
    };

    const describeSubscriptions = async (flatTriggers: FlatTrigger[]) => {
      const { flatFieldMetadataMaps, ...flatMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatObjectMetadataMaps',
          'flatFieldMetadataMaps',
          'flatEventMetadataMaps',
          'flatApplicationMaps',
        ]);

      return flatTriggers.map((flatTrigger) => ({
        ...fromFlatTriggerToChatFollowUpDto({ flatTrigger, ...flatMaps }),
        ...findTriggerRecordEventFilter({
          flatTrigger,
          flatObjectMetadataMaps: flatMaps.flatObjectMetadataMaps,
          flatFieldMetadataMaps,
        }),
        ...findTriggerAppEventFilter(flatTrigger),
      }));
    };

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
          'Have this conversation receive a message once, after a delay or at a date, repeatedly on a schedule, or each time records change or an app event happens. ' +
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

            const [result] = await describeSubscriptions([subscription]);

            return {
              success: true,
              message: 'Subscribed',
              result,
            };
          }),
      },
      [LIST_APP_EVENTS_TOOL_NAME]: {
        description:
          'List the events of installed applications this conversation can subscribe to, such as a message received in a connected tool.',
        inputSchema: z.object({}),
        execute: () =>
          reportFailure(LIST_APP_EVENTS_TOOL_NAME, async () => {
            const followableAppEvents =
              await this.followableAppEventService.findFollowableAppEvents({
                workspaceId: authContext.workspace.id,
                authContext,
                callingApplication: authContext.application,
              });

            return {
              success: true,
              message: `${followableAppEvents.length} app event(s)`,
              result: followableAppEvents.map(
                ({
                  flatEventMetadata,
                  applicationName,
                  connectedAccounts,
                }) => ({
                  universalIdentifier: flatEventMetadata.universalIdentifier,
                  applicationName,
                  label: flatEventMetadata.label,
                  description: flatEventMetadata.description,
                  properties: flatEventMetadata.schema.properties,
                  connectedAccounts: connectedAccounts?.map(
                    ({ id, name, handle }) => ({ id, name, handle }),
                  ),
                }),
              ),
            };
          }),
      },
      [LIST_SUBSCRIPTIONS_TOOL_NAME]: {
        description:
          'List what the member you are answering subscribed this conversation to.',
        inputSchema: z.object({}),
        execute: () =>
          reportFailure(LIST_SUBSCRIPTIONS_TOOL_NAME, async () => {
            const subscriptions =
              await this.conversationTriggerService.findOwnConversationTriggers(
                ownSubscriptionsScope,
              );

            return {
              success: true,
              message: `${subscriptions.length} active subscription(s)`,
              result: await describeSubscriptions(subscriptions),
            };
          }),
      },
      [UNSUBSCRIBE_TOOL_NAME]: {
        description: 'Remove a subscription of this conversation.',
        inputSchema: unsubscribeInputSchema,
        execute: ({ subscriptionId }: z.infer<typeof unsubscribeInputSchema>) =>
          reportFailure(UNSUBSCRIBE_TOOL_NAME, async () => {
            const isDeleted =
              await this.conversationTriggerService.deleteOwnConversationTrigger(
                {
                  ...ownSubscriptionsScope,
                  triggerId: subscriptionId,
                  authContext,
                },
              );

            return isDeleted
              ? { success: true, message: 'Unsubscribed' }
              : {
                  success: false,
                  message: 'No such subscription in this conversation',
                };
          }),
      },
    } satisfies ToolSet;
  }
}
