import { Injectable, Logger } from '@nestjs/common';

import { convertToModelMessages, hasToolCall, type ToolSet } from 'ai';
import omit from 'lodash.omit';
import {
  InboxThreadConversationType,
  ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
  COMPLETE_WORKSPACE_SETUP_TOOL_NAME,
  type ExtendedUIMessage,
  REACT_TO_MESSAGE_TOOL_NAME,
} from 'twenty-shared/ai';
import { type APP_LOCALES } from 'twenty-shared/translations';
import { AppPath, FeatureFlagKey } from 'twenty-shared/types';
import { getAppPath, isDefined, isEmptyObject } from 'twenty-shared/utils';

import { getAuthContextApplication } from 'src/engine/core-modules/auth/utils/get-auth-context-application.util';
import { type CodeExecutionStreamEmitter } from 'src/engine/core-modules/tool/types/code-execution-stream-emitter.type';

import { CodeInterpreterService } from 'src/engine/core-modules/code-interpreter/code-interpreter.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WAIT_FOR_DURATION_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/wait-for-duration-tool-name.constant';
import { CHAT_WAIT_PROMPT } from 'src/engine/metadata-modules/ai/ai-chat/constants/chat-wait-prompt.constant';
import { CONVERSATION_SUBSCRIPTION_PROMPT } from 'src/engine/metadata-modules/ai/ai-chat/constants/conversation-subscription-prompt.constant';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ConversationSubscriptionToolService } from 'src/engine/metadata-modules/ai/ai-chat/services/conversation-subscription-tool.service';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import {
  type AgentStepLoopInput,
  type AgentTurn,
  AgentTurnService,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { replaceUnsupportedFileParts } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/replace-unsupported-file-parts.util';
import { type BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';
import { INBOX_KEEPALIVE_INTERVAL_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-keepalive-interval-ms.constant';
import { AI_CHAT_INSTRUCTION_SECTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-instruction-sections.constant';
import { AI_CHAT_EXCLUDED_TOOL_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-excluded-tool-names.constant';
import { AI_CHAT_STREAM_FUNCTION_ID } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-stream-function-id.constant';
import { AI_CHAT_TOOL_NAMES_TO_PRELOAD } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-tool-names-to-preload.constant';
import { AI_CHAT_WORKSPACE_SETUP_STREAM_FUNCTION_ID } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-workspace-setup-stream-function-id.constant';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxMessageReactionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-message-reaction.service';
import { MessagePruningService } from 'src/engine/metadata-modules/ai/ai-chat/services/message-pruning.service';
import { createReactToMessageTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/react-to-message.tool';
import { createWorkspaceSetupAskQuestionTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/ask-question.tool';
import { createHumanInputTools } from 'src/engine/metadata-modules/ai/ai-chat/tools/create-human-input-tools.util';
import { createCompleteWorkspaceSetupTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/complete-workspace-setup.tool';
import { type InboxSender } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-sender.type';
import { type InboxAuthorizedConversation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-authorized-conversation.type';
import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';
import { type UploadedFileReference } from 'src/engine/metadata-modules/ai/ai-chat/types/uploaded-file-reference.type';
import { buildInboxThreadMembers } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-members.util';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { type WorkspaceSchemaObject } from 'src/engine/core-modules/tool-provider/types/workspace-schema-object.type';
import { buildFullSystemPrompt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-full-system-prompt.util';
import { buildWorkspaceSetupChatThreadId } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-workspace-setup-chat-thread-id.util';
import { collectReferencedSkillIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/collect-referenced-skill-ids.util';
import { collectUploadedFileReferences } from 'src/engine/metadata-modules/ai/ai-chat/utils/collect-uploaded-file-references.util';
import { createTurnAuthorizer } from 'src/engine/metadata-modules/ai/ai-chat/utils/create-turn-authorizer.util';
import { extractCodeInterpreterFiles } from 'src/engine/metadata-modules/ai/ai-chat/utils/extract-code-interpreter-files.util';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { getInboxThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-inbox-thread-member-ids.util';
import { getWorkspaceSetupSystemPrompt } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-workspace-setup-system-prompt.util';
import { hasNoAssistantMessage } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-no-assistant-message.util';
import { hasSucceededWorkspaceSetupCompletion } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-succeeded-workspace-setup-completion.util';
import { injectChatMessageSenders } from 'src/engine/metadata-modules/ai/ai-chat/utils/inject-chat-message-senders.util';
import { injectMessageTimestamps } from 'src/engine/metadata-modules/ai/ai-chat/utils/inject-message-timestamps.util';
import { sanitizeMessagePartsForModel } from 'src/engine/metadata-modules/ai/ai-chat/utils/sanitize-message-parts-for-model.util';
import { splitContextInstructions } from 'src/engine/metadata-modules/ai/ai-chat/utils/split-context-instructions.util';
import { tagAiChatExecutionScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/tag-ai-chat-execution-scope.util';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type AiModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-config.type';
import { getChatModelId } from 'src/engine/metadata-modules/ai/ai-models/utils/get-chat-model-id.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export type ChatExecutionOptions = {
  workspace: WorkspaceEntity;
  userWorkspaceId: string;
  sender: InboxSender;
  authorizedConversation: InboxAuthorizedConversation;
  streamId: string;
  turnId: string;
  messages: ExtendedUIMessage[];
  browsingContext: BrowsingContextType | null;
  waitTools: ToolSet;
  onCodeExecutionUpdate: CodeExecutionStreamEmitter;
  onCompaction: () => void;
  modelId?: string;
  abortSignal: AbortSignal;
  conversationSizeTokens: number;
  onUserCreditsExhausted: NonNullable<
    AgentStepLoopInput['onUserCreditsExhausted']
  >;
};

type ChatExecutionResult = AgentTurn & {
  getStreamError: () => unknown;
};

type ChatExecutionProfile = Pick<
  Parameters<AgentTurnService['start']>[0],
  'toolset' | 'toolChoice' | 'shouldStopAfterStep'
> & {
  functionId: string;
  assistantDisplayName: string | undefined;
  instructionSections: SystemPromptSection[];
  workspaceInstructions: string | undefined;
  browsingContext: BrowsingContextType | null;
  loadSkillContext: () => Promise<
    Pick<
      Parameters<typeof buildFullSystemPrompt>[0],
      'skillCatalog' | 'referencedSkills'
    >
  >;
  canMentionThreadMembers: boolean;
  hasFileTools: boolean;
};

@Injectable()
export class ChatExecutionService {
  private readonly logger = new Logger(ChatExecutionService.name);

  constructor(
    private readonly skillService: SkillService,
    private readonly agentActorContextService: AgentActorContextService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly codeInterpreterService: CodeInterpreterService,
    private readonly messagePruningService: MessagePruningService,
    private readonly chatActorService: InboxActorService,
    private readonly inboxMessageReactionService: InboxMessageReactionService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly agentTurnService: AgentTurnService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceSchemaCardService: WorkspaceSchemaCardService,
    private readonly conversationSubscriptionToolService: ConversationSubscriptionToolService,
  ) {}

  async streamChat({
    workspace,
    userWorkspaceId,
    sender,
    authorizedConversation,
    streamId,
    turnId,
    messages,
    browsingContext,
    waitTools,
    onCodeExecutionUpdate,
    onCompaction,
    modelId,
    abortSignal,
    conversationSizeTokens,
    onUserCreditsExhausted,
  }: ChatExecutionOptions): Promise<ChatExecutionResult> {
    const { authContext, thread } = authorizedConversation;
    const threadId = thread.id;
    const getAuthorizedConversation = createTurnAuthorizer({
      authorize: () =>
        this.chatActorService.resolveAuthorizedConversation({
          workspaceId: workspace.id,
          threadId,
          sender,
        }),
      authorization: authorizedConversation,
      maxAgeMs: INBOX_KEEPALIVE_INTERVAL_MS,
    });
    const resolveExecutionContext = async (): Promise<ToolContext> => {
      const { authContext: currentAuthContext } =
        await getAuthorizedConversation();

      return {
        ...toolContext,
        authContext: currentAuthContext,
        application: getAuthContextApplication(currentAuthContext),
        resolveExecutionContext: undefined,
      };
    };
    const { actorMetadata, userId, userContext } =
      await this.agentActorContextService.buildUserAndAgentActorContext(
        userWorkspaceId,
        workspace.id,
      );

    const locale = userContext.locale as keyof typeof APP_LOCALES;

    const toolContext: ToolContext = {
      workspaceId: workspace.id,
      actorMetadata,
      userId,
      userWorkspaceId,
      threadId,
      locale,
      onCodeExecutionUpdate,
      authContext,
      application: getAuthContextApplication(authContext),
      resolveExecutionContext,
    };

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatWorkspaceMemberMaps',
      ]);
    const threadMembers = buildInboxThreadMembers({
      workspaceMemberIds: getInboxThreadMemberIds(thread),
      workspaceMemberById: flatWorkspaceMemberMaps.byId,
    });
    const executionProfile = await this.buildExecutionProfile({
      thread,
      workspace,
      userWorkspaceId,
      messages,
      browsingContext,
      waitTools,
      toolContext,
      authContext,
    });

    let lastUnderlyingStreamError: unknown;

    const turn = await this.agentTurnService.start({
      workspace,
      modelId: getChatModelId({ requestedModelId: modelId, workspace }),
      toolset: executionProfile.toolset,
      buildContext: async ({ registeredModel, modelConfig, toolset }) => {
        tagAiChatExecutionScope({
          functionId: executionProfile.functionId,
          modelId: registeredModel.modelId,
        });

        const { preparedMessages, codeInterpreterFiles } = this.prepareMessages(
          {
            workspace,
            messages,
            modelConfig,
            browsingContext: executionProfile.browsingContext,
            workspaceMemberId: authContext.workspaceMemberId,
            timezone: userContext.timezone,
            hasFileTools: executionProfile.hasFileTools,
          },
        );
        const { contexts, conversation } = splitContextInstructions(
          await convertToModelMessages(
            sanitizeMessagePartsForModel({
              messages: preparedMessages,
              directlyCallableToolNames: new Set(Object.keys(toolset.tools)),
              replacedRecordToolNames: toolset.replacedRecordToolNames,
            }),
          ),
        );

        const pruningResult =
          this.messagePruningService.pruneIfOverContextWindowLimit(
            conversation,
            modelConfig.contextWindowTokens,
            conversationSizeTokens,
          );

        if (pruningResult.isStillOverLimit) {
          throw new AiException(
            'This conversation is too long for the model to process. Please start a new thread.',
            AiExceptionCode.CONTEXT_WINDOW_EXCEEDED,
          );
        }

        if (pruningResult.wasPruned) {
          onCompaction();
        }

        const [skillContext, workspaceSchema] = await Promise.all([
          executionProfile.loadSkillContext(),
          // the schema only saves discovery calls, so a failure leaves the turn without it
          this.workspaceSchemaCardService
            .findQueryableObjects({
              workspaceId: workspace.id,
              authContext,
              toolCatalog: toolset.toolCatalog,
            })
            .catch((error): WorkspaceSchemaObject[] => {
              this.logger.warn(
                `Workspace schema unavailable for workspace ${workspace.id}: ${formatErrorWithCause(error)}`,
              );

              return [];
            }),
        ]);
        const { sharedSystemPrompt, conversationSystemPrompt } =
          buildFullSystemPrompt({
            assistantDisplayName: executionProfile.assistantDisplayName,
            instructionSections: executionProfile.instructionSections,
            toolCatalog: toolset.toolCatalog,
            ...skillContext,
            preloadedTools: toolset.directToolNames,
            uploadedFilesContext: executionProfile.hasFileTools
              ? {
                  uploadedFiles: collectUploadedFileReferences(messages),
                  codeInterpreterFiles,
                }
              : undefined,
            workspaceInstructions: executionProfile.workspaceInstructions,
            workspaceSchema,
            userContext,
            threadMembers,
            canMentionThreadMembers: executionProfile.canMentionThreadMembers,
            workspaceMemberId: authContext.workspaceMemberId,
          });

        return {
          systemPrompt: sharedSystemPrompt,
          contextMessages: [
            ...contexts,
            { role: 'system', content: conversationSystemPrompt },
          ],
          messages: pruningResult.messages,
        };
      },
      promptCacheKey: threadId,
      shouldIncludeReasoningSummary: true,
      toolChoice: executionProfile.toolChoice,
      abortSignal,
      shouldStopAfterStep: executionProfile.shouldStopAfterStep,
      billing: {
        workspaceId: workspace.id,
        operationType: UsageOperationType.AI_CHAT_TOKEN,
        webSearchOperationType: UsageOperationType.WEB_SEARCH,
        spenders: { userWorkspaceId },
      },
      onUserCreditsExhausted,
      telemetry: {
        functionId: executionProfile.functionId,
        workspaceId: workspace.id,
        userWorkspaceId,
        threadId,
        turnId,
        streamId,
      },
      beforeStep: getAuthorizedConversation,
      metricsScope: 'chat',
      onError: (error) => {
        lastUnderlyingStreamError = error;
        this.logger.error(
          `Stream ${streamId} emitted an error: ${formatErrorWithCause(error)}`,
        );
      },
    });

    return { ...turn, getStreamError: () => lastUnderlyingStreamError };
  }

  private async buildExecutionProfile({
    thread,
    workspace,
    userWorkspaceId,
    messages,
    browsingContext,
    waitTools,
    toolContext,
    authContext,
  }: Pick<ChatExecutionOptions, 'waitTools'> & {
    thread: Pick<InboxThreadWorkspaceEntity, 'id' | 'conversationType'>;
    workspace: Pick<
      WorkspaceEntity,
      'id' | 'aiChatAssistantProfile' | 'aiAdditionalInstructions'
    >;
    userWorkspaceId: string;
    messages: ExtendedUIMessage[];
    browsingContext: BrowsingContextType | null;
    toolContext: ToolContext;
    authContext: UserWorkspaceAuthContext;
  }): Promise<ChatExecutionProfile> {
    const isAiChatInboxEnabled = await this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      workspace.id,
    );
    const baseProfile = {
      functionId: AI_CHAT_STREAM_FUNCTION_ID,
      assistantDisplayName: isAiChatInboxEnabled
        ? workspace.aiChatAssistantProfile.displayName
        : undefined,
      instructionSections: AI_CHAT_INSTRUCTION_SECTIONS,
      workspaceInstructions: workspace.aiAdditionalInstructions ?? undefined,
      toolChoice: 'auto',
    } satisfies Partial<ChatExecutionProfile>;

    if (
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
    ) {
      return {
        ...baseProfile,
        toolset: {
          registryAccess: { type: 'none' },
          nativeToolOptions: { webSearch: false, twitterSearch: false },
        },
        browsingContext: null,
        loadSkillContext: () =>
          Promise.resolve({ skillCatalog: [], referencedSkills: [] }),
        canMentionThreadMembers: false,
        hasFileTools: false,
      };
    }

    const isWorkspaceSetupConversation =
      thread.id ===
      buildWorkspaceSetupChatThreadId({
        workspaceId: workspace.id,
        userWorkspaceId,
      });
    const isSettingUpWorkspace =
      isWorkspaceSetupConversation &&
      !hasSucceededWorkspaceSetupCompletion(messages);
    const canSubscribe = isAiChatInboxEnabled && !isSettingUpWorkspace;
    const latestUserMessage = [...messages]
      .reverse()
      .find((message) => message.role === InboxMessageRole.USER);
    // a paused conversation shows as waiting in the inbox only
    const offeredWaitTools = isAiChatInboxEnabled
      ? omit(waitTools ?? {}, [WAIT_FOR_DURATION_TOOL_NAME])
      : {};
    const assistantProfile: ChatExecutionProfile = {
      ...baseProfile,
      instructionSections: [
        ...baseProfile.instructionSections,
        ...(isEmptyObject(offeredWaitTools)
          ? []
          : [{ title: 'Waiting', content: CHAT_WAIT_PROMPT }]),
        ...(canSubscribe
          ? [
              {
                title: 'Coming back later',
                content: CONVERSATION_SUBSCRIPTION_PROMPT,
              },
            ]
          : []),
      ],
      toolset: {
        registryAccess: {
          type: 'assistant',
          toolContext: {
            ...toolContext,
            excludedToolNames: isWorkspaceSetupConversation
              ? new Set([
                  ...AI_CHAT_EXCLUDED_TOOL_NAMES,
                  ATTACH_CONVERSATION_TO_RECORDS_TOOL_NAME,
                ])
              : AI_CHAT_EXCLUDED_TOOL_NAMES,
          },
          preloadedToolNames: AI_CHAT_TOOL_NAMES_TO_PRELOAD,
        },
        pausingTools: { ...createHumanInputTools(), ...offeredWaitTools },
        canProposeToolCalls: true,
        extraTools: {
          ...(canSubscribe
            ? this.conversationSubscriptionToolService.createTools({
                workspaceId: workspace.id,
                threadId: thread.id,
                authContext,
              })
            : {}),
          ...(isAiChatInboxEnabled && isDefined(latestUserMessage)
            ? {
                [REACT_TO_MESSAGE_TOOL_NAME]: createReactToMessageTool({
                  reactToLatestMemberMessage: (emoji) =>
                    this.inboxMessageReactionService.addAssistantReaction({
                      messageId: latestUserMessage.id,
                      emoji,
                      workspaceId: workspace.id,
                      agentId: null,
                    }),
                }),
              }
            : {}),
        },
      },
      browsingContext,
      loadSkillContext: async () => ({
        skillCatalog: await this.skillService.findAllFlatSkills(workspace.id),
        referencedSkills: await this.skillService.findFlatSkillsByIds(
          collectReferencedSkillIds(messages),
          workspace.id,
        ),
      }),
      canMentionThreadMembers: isAiChatInboxEnabled,
      hasFileTools: true,
    };

    if (!isSettingUpWorkspace) {
      return assistantProfile;
    }

    return {
      ...assistantProfile,
      functionId: AI_CHAT_WORKSPACE_SETUP_STREAM_FUNCTION_ID,
      instructionSections: [
        {
          title: 'Workspace Setup Instructions',
          content: getWorkspaceSetupSystemPrompt(workspace.id),
        },
      ],
      workspaceInstructions: undefined,
      toolset: {
        ...assistantProfile.toolset,
        pausingTools: createHumanInputTools({
          askQuestionTool: createWorkspaceSetupAskQuestionTool(),
        }),
        extraTools: {
          [COMPLETE_WORKSPACE_SETUP_TOOL_NAME]:
            createCompleteWorkspaceSetupTool(),
          ...assistantProfile.toolset.extraTools,
        },
      },
      // every step of the kickoff turn is forced so it cannot end in prose; stopWhen ends it at the first pausing tool call
      toolChoice: hasNoAssistantMessage(messages) ? 'required' : 'auto',
      shouldStopAfterStep: hasToolCall(COMPLETE_WORKSPACE_SETUP_TOOL_NAME),
    };
  }

  private prepareMessages({
    workspace,
    messages,
    modelConfig,
    browsingContext,
    workspaceMemberId,
    timezone,
    hasFileTools,
  }: {
    workspace: WorkspaceEntity;
    messages: ExtendedUIMessage[];
    modelConfig: AiModelConfig;
    browsingContext: BrowsingContextType | null;
    workspaceMemberId: string;
    timezone: string | null;
    hasFileTools: boolean;
  }): {
    preparedMessages: ExtendedUIMessage[];
    codeInterpreterFiles: UploadedFileReference[];
  } {
    const isCodeInterpreterEnabled =
      hasFileTools && this.codeInterpreterService.isEnabled();

    let processedMessages = replaceUnsupportedFileParts(
      messages,
      modelConfig.modalities,
      isCodeInterpreterEnabled,
    );
    let codeInterpreterFiles: UploadedFileReference[] = [];

    if (isCodeInterpreterEnabled) {
      const extracted = extractCodeInterpreterFiles(processedMessages);

      processedMessages = extracted.processedMessages;
      codeInterpreterFiles = extracted.extractedFiles.map(
        ({ filename, fileId }) => ({ filename, fileId }),
      );
    }

    if (isDefined(browsingContext)) {
      processedMessages = this.injectBrowsingContextIntoLastUserMessage(
        processedMessages,
        this.buildContextFromBrowsingContext(workspace, browsingContext),
      );
    }

    return {
      preparedMessages: injectMessageTimestamps(
        injectChatMessageSenders({
          messages: processedMessages,
          currentWorkspaceMemberId: workspaceMemberId,
        }),
        timezone,
      ),
      codeInterpreterFiles,
    };
  }

  private injectBrowsingContextIntoLastUserMessage(
    messages: ExtendedUIMessage[],
    contextString: string,
  ): ExtendedUIMessage[] {
    const lastUserIndex = messages
      .map((message) => message.role)
      .lastIndexOf('user');

    if (lastUserIndex === -1) {
      return messages;
    }

    const lastUserMessage = messages[lastUserIndex];
    const browsingContextPart = {
      type: 'text' as const,
      text: `<browsing_context note="What the user has open. Use it only when the user refers to it (for example 'this account' or 'here'), and then use its IDs in tool calls as needed. Do not act on it otherwise.">\n${contextString}\n</browsing_context>`,
    };

    return [
      ...messages.slice(0, lastUserIndex),
      {
        ...lastUserMessage,
        parts: [...lastUserMessage.parts, browsingContextPart],
      },
      ...messages.slice(lastUserIndex + 1),
    ];
  }

  private buildContextFromBrowsingContext(
    workspace: WorkspaceEntity,
    browsingContext: BrowsingContextType,
  ): string {
    switch (browsingContext.type) {
      case 'recordPage':
        return this.buildRecordPageContext(
          workspace,
          browsingContext.objectNameSingular,
          browsingContext.recordId,
          browsingContext.pageLayoutId,
          browsingContext.activeTabId,
        );
      case 'listView':
        return this.buildListViewContext(browsingContext);
      case 'settingsPage':
        return this.buildSettingsPageContext(workspace, browsingContext.path);
      default:
        // browsing context comes from unvalidated client JSON
        return '';
    }
  }

  private buildRecordPageContext(
    workspace: WorkspaceEntity,
    objectNameSingular: string,
    recordId: string,
    pageLayoutId?: string,
    activeTabId?: string | null,
  ): string {
    const resourceUrl = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
      pathname: getAppPath(AppPath.RecordShowPage, {
        objectNameSingular,
        objectRecordId: recordId,
      }),
    });

    let context = `The user is viewing a ${objectNameSingular} record (ID: ${recordId}, URL: ${resourceUrl}). Use tools to fetch record details if needed.`;

    if (isDefined(pageLayoutId)) {
      context += `\nPage layout ID: ${pageLayoutId}.`;
    }

    if (isDefined(activeTabId)) {
      context += `\nActive tab ID: ${activeTabId}.`;
    }

    return context;
  }

  private buildListViewContext(browsingContext: {
    type: 'listView';
    objectNameSingular: string;
    viewId: string;
    viewName: string;
    filterDescriptions: string[];
  }): string {
    const { objectNameSingular, viewId, viewName, filterDescriptions } =
      browsingContext;

    let context = `The user is viewing a list of ${objectNameSingular} records in a view called "${viewName}" (viewId: ${viewId}).`;

    if (filterDescriptions.length > 0) {
      context += `\nFilters applied: ${filterDescriptions.join(', ')}`;
    }

    context += `\nUse get_view_query_parameters tool with this viewId to get the exact filter/sort parameters for querying records.`;

    return context;
  }

  private buildSettingsPageContext(
    workspace: WorkspaceEntity,
    path: string,
  ): string {
    const resourceUrl = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
      pathname: path,
    });

    return `The user is on the settings page ${resourceUrl}. When they talk about what this page shows (for example "this rule" or "my rule"), they mean the item at this path.`;
  }
}
