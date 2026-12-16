import { NestFactory } from '@nestjs/core';
import {
  GraphQLSchemaBuilderModule,
  GraphQLSchemaFactory,
} from '@nestjs/graphql';

import { parse, validate, validateSchema } from 'graphql';

import { LegacyInboxMessagePartResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message-part.resolver';
import { LegacyInboxMessageResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message.resolver';
import { InboxMessagePartResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message-part.resolver';
import { InboxMessageResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message.resolver';
import { LegacyInboxChannelResolver } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel.resolver';
import { LegacyInboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-thread.resolver';
import { AgentInboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/agent-inbox-thread.resolver';
import { InboxChannelConversationResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-channel-conversation.resolver';
import { InboxChannelFieldsResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-channel-fields.resolver';
import { InboxChannelResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-channel.resolver';
import { InboxHistoryResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-history.resolver';
import { InboxMessageReactionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-message-reaction.resolver';
import { InboxSubscriptionResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-subscription.resolver';
import { InboxThreadParticipantResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread-participant.resolver';
import { InboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread.resolver';
import { InboxResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox.resolver';
import { WorkspaceSetupChatResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/workspace-setup-chat.resolver';

it('accepts existing and new inbox operations and fragments', async () => {
  const application = await NestFactory.createApplicationContext(
    GraphQLSchemaBuilderModule,
    { logger: false },
  );

  try {
    const schema = await application
      .get(GraphQLSchemaFactory)
      .create([
        AgentInboxThreadResolver,
        InboxResolver,
        InboxChannelResolver,
        InboxChannelConversationResolver,
        InboxChannelFieldsResolver,
        InboxThreadParticipantResolver,
        InboxThreadResolver,
        InboxSubscriptionResolver,
        InboxHistoryResolver,
        InboxMessageReactionResolver,
        WorkspaceSetupChatResolver,
        InboxMessageResolver,
        InboxMessagePartResolver,
        LegacyInboxThreadResolver,
        LegacyInboxChannelResolver,
        LegacyInboxMessageResolver,
        LegacyInboxMessagePartResolver,
      ]);

    expect(validateSchema(schema)).toEqual([]);

    const document = parse(`
      query History($id: UUID!, $status: AgentChatChannelThreadStatus, $inboxStatus: InboxChannelConversationStatus) {
        chatThread(id: $id) { ... on AgentChatThread { totalInputCredits } }
        inboxConversation(id: $id) { ... on InboxConversation { totalInputCredits } }
        chatMessages(threadId: $id) {
          ... on AgentMessage {
            parts { ... on AgentMessagePart { fileUrl fileMediaType } }
            reactions { ... on AgentMessageReactionSummary { emoji } }
          }
        }
        inboxConversationMessages(threadId: $id) {
          ... on InboxConversationMessage {
            parts { ... on InboxConversationMessagePart { fileUrl fileMediaType } }
            reactions { ... on InboxMessageReactionSummary { emoji } }
          }
        }
        agentChatChannelThreadIds(channelId: $id, status: $status) { threadIds }
        inboxChannelConversationIds(channelId: $id, status: $inboxStatus) { threadIds }
      }
      mutation Channels($old: CreateAgentChatChannelInput!, $input: CreateInboxChannelInput!) {
        createAgentChatChannel(input: $old) { ... on AgentChatChannel { id isCustom } }
        createInboxChannel(input: $input) { ... on InboxChannel { id isCustom } }
      }
      mutation Assign($id: UUID!, $assignee: UUID) {
        assignAgentChatThread(threadId: $id, assigneeWorkspaceMemberId: $assignee)
        assignInboxConversation(threadId: $id, assigneeWorkspaceMemberId: $assignee)
      }
      mutation Triage($ids: [UUID!]!, $old: AgentChatInboxAction!, $action: InboxAction!) {
        updateAgentChatThreadInboxState(threadIds: $ids, action: $old) {
          ... on AgentChatThreadParticipant { id }
        }
        updateInboxConversationState(threadIds: $ids, action: $action) {
          ... on InboxConversationParticipant { id }
        }
      }
      subscription LegacyConversation($agent: UUID!, $key: String!) {
        onAgentChatEvent(agentUniversalIdentifier: $agent, threadKey: $key) {
          ... on AgentChatEvent { threadId event }
        }
      }
      subscription Run($runId: UUID!) {
        onAgentChatEvent(runId: $runId) { ... on AgentChatEvent { threadId event } }
      }
      subscription Conversation($agent: UUID!, $key: String!) {
        onInboxEvent(agentUniversalIdentifier: $agent, threadKey: $key) {
          ... on InboxEvent { threadId event }
        }
      }
    `);

    expect(validate(schema, document)).toEqual([]);
    const subscriptions = schema.getSubscriptionType()!.getFields();

    expect(subscriptions.onAgentChatEvent.deprecationReason).toBeUndefined();
    expect(
      Object.fromEntries(
        subscriptions.onAgentChatEvent.args.map(
          ({ name, deprecationReason }) => [name, deprecationReason],
        ),
      ),
    ).toEqual({
      threadId: expect.stringContaining('onInboxEvent'),
      agentUniversalIdentifier: expect.stringContaining('onInboxEvent'),
      threadKey: expect.stringContaining('onInboxEvent'),
      runId: undefined,
    });

    const threadlessInboxSubscription = parse(`
      subscription InvalidRun($runId: UUID!) {
        onInboxEvent(runId: $runId) { event }
      }
    `);

    expect(validate(schema, threadlessInboxSubscription)).toMatchObject([
      { message: expect.stringContaining('Unknown argument "runId"') },
    ]);
  } finally {
    await application.close();
  }
});
