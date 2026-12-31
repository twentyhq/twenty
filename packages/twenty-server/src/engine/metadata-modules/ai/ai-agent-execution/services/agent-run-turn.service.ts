import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  convertToModelMessages,
  generateText,
  jsonSchema,
  type LanguageModelUsage,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  Output,
  type StepResult,
  type TextStreamPart,
  type ToolSet,
  type UIMessageStreamWriter,
} from 'ai';
import { type RunAgentMessage } from 'twenty-shared/application';
import {
  type AgentResponseFormat,
  type AgentResponseSchema,
  type ExtendedUIMessage,
  ToolCategory,
} from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';
import { type Repository } from 'typeorm';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { buildToolCatalogSection } from 'src/engine/core-modules/tool-provider/utils/build-tool-catalog-section.util';
import { OUTPUT_NAVIGATION_TOOL_NAMES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/output-navigation-tool-names.constant';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AGENT_RUN_EXCLUDED_TOOL_NAMES } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-excluded-tool-names.constant';
import { OPEN_ENDED_AGENT_REGISTRY_TOOL_CATEGORIES } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/open-ended-agent-registry-tool-categories.constant';
import { PRELOADED_AGENT_REGISTRY_TOOL_CATEGORIES } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/preloaded-agent-registry-tool-categories.constant';
import { SCOPED_AGENT_RUN_ACTION_TOOL_NAMES } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/scoped-agent-run-action-tool-names.constant';
import { endsOnPausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/ends-on-pausing-tool-call.util';
import { resolveAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-auth-context.util';
import { type AgentRegistryAccess } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-toolset.service';
import {
  type AgentTurn,
  AgentTurnService,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { RunAgentAttachmentService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/run-agent-attachment.service';
import { type AgentExecutionResult } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-execution-result.type';
import { type AgentRunExecutionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-execution-context.type';
import { type AgentRunToolsetOverride } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-toolset-override.type';
import { type AgentRunUsageOperationType } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-usage-operation-type.type';
import {
  type ResolvedAgentRunPersona,
  type ResolvedConfiguredAgentRunPersona,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { AgentRunTurnStarterRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn-starter-registry.service';
import { type AgentToolLoadingStrategy } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-tool-loading-strategy.type';
import { assertAgentResponseFormatHasOutputFieldsOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/assert-agent-response-format-has-output-fields-or-throw.util';
import { buildAgentRunCurrentDateSection } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-current-date-section.util';
import { buildStrictAgentResponseSchema } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-strict-agent-response-schema.util';
import { getCallLevelProviderOptions } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/provider-options.util';
import { replaceUnsupportedFileParts } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/replace-unsupported-file-parts.util';
import { STRUCTURED_OUTPUT_SYSTEM_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/structured-output-system-prompt.constant';
import { NATIVE_WEB_SEARCH_COST_PER_CALL_DOLLARS } from 'src/engine/metadata-modules/ai/ai-billing/constants/native-web-search-cost-per-call-dollars';
import {
  AiBillingService,
  type WebSearchOperationType,
} from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { type AgentTurnUsageStep } from 'src/engine/metadata-modules/ai/ai-billing/utils/add-step-to-agent-turn-usage.util';
import { convertDollarsToCreditsMicro } from 'src/engine/metadata-modules/ai/ai-billing/utils/convert-dollars-to-credits-micro.util';
import { countNativeWebSearchCallsFromSteps } from 'src/engine/metadata-modules/ai/ai-billing/utils/count-native-web-search-calls-from-steps.util';
import { EMPTY_LANGUAGE_MODEL_USAGE } from 'src/engine/metadata-modules/ai/ai-billing/constants/empty-language-model-usage';
import { mergeLanguageModelUsage } from 'src/engine/metadata-modules/ai/ai-billing/utils/merge-language-model-usage.util';
import {
  type AgentTurnFinish,
  type AgentTurnStreamResult,
  type AgentTurnStreamSource,
} from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { AGENT_TURN_INTERRUPTED_ERROR } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-turn-interrupted-error.constant';
import { createHumanInputTools } from 'src/engine/metadata-modules/ai/ai-chat/tools/create-human-input-tools.util';
import { buildAiTelemetry } from 'src/engine/metadata-modules/ai/ai-models/utils/build-ai-telemetry.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

export type AgentRunTurnInput = {
  persona: ResolvedAgentRunPersona;
  turnId: string;
  // absent for a turn that holds no conversation
  streamId?: string;
  writer: UIMessageStreamWriter<ExtendedUIMessage>;
  responseFormat?: AgentResponseFormat;
  messages: RunAgentMessage[];
  // a continued conversation, with the tool calls and results plain run messages cannot carry
  priorMessages?: ExtendedUIMessage[];
  pausingTools?: ToolSet;
  canAskHumans?: boolean;
  isReviewed: boolean;
  baseSystemPrompt: string;
  workspaceId: string;
  threadId?: string;
  executionContext: AgentRunExecutionContext;
  toolLoadingStrategy?: AgentToolLoadingStrategy;
  toolsetOverride?: AgentRunToolsetOverride;
  usageOperationType?: AgentRunUsageOperationType;
  abortSignal?: AbortSignal;
};

type ConfiguredAgentRunTurnInput = AgentRunTurnInput & {
  persona: ResolvedConfiguredAgentRunPersona;
};

export type StartedAgentRunTurn = {
  turn: AgentTurn;
  source: AgentTurnStreamSource;
  // some models refuse a JSON response format alongside tools, so only a turn without any asks for it upfront
  isStructuredOutputInSameRequest: boolean;
  // what the turn's own builder still does once its reply is saved
  onFinished?: (result: {
    streamed: AgentTurnStreamResult;
    finish: AgentTurnFinish | null;
  }) => Promise<void>;
};

export type CompletedAgentRunTurn = AgentExecutionResult & {
  // a follow-up structured output request is not part of the stream, so the turn's usage must add it
  structuredOutputSteps: AgentTurnUsageStep[];
};

const buildStructuredOutput = (schema: AgentResponseSchema) =>
  Output.object({
    schema: jsonSchema(buildStrictAgentResponseSchema(schema)),
  });

const WEB_SEARCH_OPERATION_TYPE_BY_USAGE_OPERATION_TYPE: Record<
  AgentRunUsageOperationType,
  WebSearchOperationType
> = {
  [UsageOperationType.AI_CHAT_TOKEN]: UsageOperationType.WEB_SEARCH,
  [UsageOperationType.AI_WORKFLOW_TOKEN]:
    UsageOperationType.AI_WORKFLOW_WEB_SEARCH,
};

const buildSpenders = ({
  persona,
  executionContext,
}: Pick<
  ConfiguredAgentRunTurnInput,
  'persona' | 'executionContext'
>): UsageSpenders => ({
  userWorkspaceId: executionContext.userWorkspaceId,
  agentId: persona.agentId,
  applicationId: persona.application.id,
});

@Injectable()
export class AgentRunTurnService {
  constructor(
    private readonly agentTurnService: AgentTurnService,
    private readonly turnStarterRegistry: AgentRunTurnStarterRegistryService,
    private readonly aiBillingService: AiBillingService,
    private readonly runAgentAttachmentService: RunAgentAttachmentService,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async startTurn(input: AgentRunTurnInput): Promise<StartedAgentRunTurn> {
    const { persona } = input;

    return persona.type === 'assistant'
      ? this.turnStarterRegistry
          .getHandlerOrThrow(persona.type)
          .startTurn({ ...input, persona })
      : this.startConfiguredTurn({ ...input, persona });
  }

  private async startConfiguredTurn({
    persona,
    responseFormat,
    messages,
    baseSystemPrompt,
    workspaceId,
    threadId,
    executionContext,
    toolLoadingStrategy = 'preload',
    priorMessages = [],
    pausingTools = {},
    canAskHumans = false,
    isReviewed,
    toolsetOverride,
    usageOperationType = UsageOperationType.AI_WORKFLOW_TOKEN,
    abortSignal,
  }: ConfiguredAgentRunTurnInput): Promise<StartedAgentRunTurn> {
    if (!isNonEmptyArray(messages) && !isNonEmptyArray(priorMessages)) {
      throw new AiException(
        'Provide at least one message to run an agent',
        AiExceptionCode.INVALID_AGENT_INPUT,
      );
    }

    assertAgentResponseFormatHasOutputFieldsOrThrow(responseFormat);

    const nativeToolOptions = {
      webSearch: persona.modelConfiguration?.webSearch?.enabled ?? false,
      twitterSearch:
        persona.modelConfiguration?.twitterSearch?.enabled ?? false,
    };

    if (
      isDefined(toolsetOverride) &&
      (canAskHumans ||
        isNonEmptyArray(Object.keys(pausingTools)) ||
        nativeToolOptions.webSearch ||
        nativeToolOptions.twitterSearch)
    ) {
      throw new AiException(
        'A toolset override cannot be combined with other tools',
        AiExceptionCode.INVALID_AGENT_INPUT,
      );
    }

    const { userWorkspaceId } = executionContext;
    const spenders = buildSpenders({ persona, executionContext });

    await this.aiBillingService.assertAiExecutionAllowed({
      workspaceId,
      operationType: usageOperationType,
      spenders,
    });

    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });
    const registryAccess = await this.buildAgentRegistryAccess({
      persona,
      workspaceId,
      threadId,
      executionContext,
      toolLoadingStrategy,
      toolsetOverride,
      canAskHumans,
      isReviewed,
    });
    const extraTools = toolsetOverride?.extraTools ?? {};

    const hasTools =
      registryAccess.type !== 'none' ||
      isNonEmptyArray(Object.keys(extraTools)) ||
      canAskHumans ||
      isNonEmptyArray(Object.keys(pausingTools)) ||
      nativeToolOptions.webSearch ||
      nativeToolOptions.twitterSearch;

    if (!isDefined(workspace)) {
      throw new AiException(
        `Workspace ${workspaceId} not found`,
        AiExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    const memberTimeZone = isUserAuthContext(executionContext.authContext)
      ? executionContext.authContext.workspaceMember.timeZone
      : undefined;

    const turn = await this.agentTurnService.start({
      workspace,
      modelId: persona.modelId,
      toolset: {
        registryAccess,
        nativeToolOptions,
        pausingTools: {
          ...pausingTools,
          ...(canAskHumans ? createHumanInputTools() : {}),
        },
        canProposeToolCalls: canAskHumans,
        extraTools,
      },
      buildContext: async ({ modelConfig, toolset }) => ({
        systemPrompt: `${baseSystemPrompt}\n\n${persona.instructions}${
          registryAccess.type === 'catalog'
            ? buildToolCatalogSection(toolset.toolCatalog, [])
            : ''
        }`,
        contextMessages: [
          {
            role: 'system',
            content: buildAgentRunCurrentDateSection({
              now: new Date(),
              timeZone: memberTimeZone,
            }),
          },
        ],
        messages: [
          ...(await convertToModelMessages(
            replaceUnsupportedFileParts(
              priorMessages,
              modelConfig.modalities,
              false,
            ),
          )),
          ...(await this.runAgentAttachmentService.buildModelMessagesOrThrow({
            messages,
            workspaceId,
            modalities: modelConfig.modalities,
          })),
        ],
      }),
      promptCacheKey: persona.promptCacheKey,
      output:
        !hasTools && responseFormat?.type === 'json'
          ? buildStructuredOutput(responseFormat.schema)
          : undefined,
      abortSignal,
      billing: {
        workspaceId,
        operationType: usageOperationType,
        webSearchOperationType:
          WEB_SEARCH_OPERATION_TYPE_BY_USAGE_OPERATION_TYPE[usageOperationType],
        spenders,
      },
      telemetry: {
        functionId: 'agent-execution',
        workspaceId,
        userWorkspaceId,
        agentId: persona.agentId ?? undefined,
      },
      // nobody resends a background run, so a provider error after streaming started is retried here
      streamRetries: 2,
      metricsScope: 'agent',
    });

    let streamError: unknown;

    return {
      turn,
      source: {
        // a retried provider error never reaches the stream, so only an error part fails the run
        parts: turn.stream.stream.pipeThrough(
          new TransformStream<TextStreamPart<ToolSet>, TextStreamPart<ToolSet>>(
            {
              transform: (part, controller) => {
                // a stop can surface as the provider's abort error, and is recorded as a stop instead
                if (part.type === 'error' && !abortSignal?.aborted) {
                  streamError ??= part.error;
                }

                controller.enqueue(part);
              },
            },
          ),
        ),
        modelConfig: turn.modelConfig,
        getStreamError: () => streamError,
      },
      isStructuredOutputInSameRequest: !hasTools,
    };
  }

  // a follow-up structured output request is not part of the stream, so its usage is added to the turn's here
  async completeTurn({
    started: { turn, isStructuredOutputInSameRequest },
    persona,
    responseFormat,
    workspaceId,
    executionContext,
    usageOperationType = UsageOperationType.AI_WORKFLOW_TOKEN,
    abortSignal,
  }: Pick<
    AgentRunTurnInput,
    | 'persona'
    | 'responseFormat'
    | 'workspaceId'
    | 'executionContext'
    | 'usageOperationType'
    | 'abortSignal'
  > & {
    started: StartedAgentRunTurn;
  }): Promise<CompletedAgentRunTurn> {
    const { userWorkspaceId } = executionContext;
    const {
      text,
      usage: loopUsage,
      steps: loopSteps,
    } = await this.readLoopResultOrThrow({ turn, abortSignal });
    const { registeredModel, toolset } = turn;
    const isPaused = endsOnPausingToolCall({
      steps: loopSteps,
      offeredToolNames: toolset.offeredPausingToolNames,
    });
    const agentSchema =
      responseFormat?.type === 'json' ? responseFormat.schema : undefined;

    const stopReason = turn.getStopReason();
    let result: object = { response: text };
    let usage = loopUsage;
    let steps = loopSteps;
    let structuredOutputSteps: AgentTurnUsageStep[] = [];

    const isStopped = () => abortSignal?.aborted ?? false;
    // a stopped run fails whatever it returned, so it spends no request on its output
    const isStructuredOutputExpected =
      isDefined(agentSchema) &&
      !isPaused &&
      !isDefined(stopReason) &&
      !isStopped();

    if (isStructuredOutputExpected && isStructuredOutputInSameRequest) {
      result = await this.readSameRequestOutputOrThrow(turn);
    } else if (isStructuredOutputExpected && persona.type !== 'assistant') {
      const structuredResult = await generateText({
        instructions: STRUCTURED_OUTPUT_SYSTEM_PROMPT,
        model: registeredModel.model,
        prompt: `The agent's written reply:\n\n${text}`,
        output: buildStructuredOutput(agentSchema),
        abortSignal,
        providerOptions: getCallLevelProviderOptions({
          sdkPackage: registeredModel.sdkPackage,
          providerOptions: undefined,
          promptCacheKey: persona.promptCacheKey,
        }),
        ...buildAiTelemetry({
          functionId: 'agent-structured-output',
          isContentRecordingAllowed: turn.isContentRecordingAllowed,
          workspaceId,
          userWorkspaceId,
          agentId: persona.agentId ?? undefined,
        }),
      }).catch((error: unknown) => {
        // a stop during this request ends the run as stopped, which needs no output
        if (isStopped()) {
          return null;
        }

        throw error;
      });

      if (isDefined(structuredResult)) {
        void this.aiBillingService.calculateAndBillUsage({
          modelId: registeredModel.modelId,
          billingInput: { usage: structuredResult.usage },
          workspaceId,
          operationType: usageOperationType,
          spenders: buildSpenders({ persona, executionContext }),
        });

        usage = mergeLanguageModelUsage(usage, structuredResult.usage);
        steps = [...steps, ...structuredResult.steps];
        structuredOutputSteps = structuredResult.steps;

        if (structuredResult.output == null) {
          throw new AiException(
            'Failed to generate structured output from execution results',
            AiExceptionCode.AGENT_EXECUTION_FAILED,
          );
        }

        result = structuredResult.output as object;
      }
    }

    const nativeWebSearchCallCount = countNativeWebSearchCallsFromSteps(steps);
    const totalCostInDollars =
      this.aiBillingService.calculateStepsCost(registeredModel.modelId, steps) +
      nativeWebSearchCallCount * NATIVE_WEB_SEARCH_COST_PER_CALL_DOLLARS;

    return {
      result,
      usage,
      nativeWebSearchCallCount,
      stopReason,
      // out of credits fails the execution even if it asked something, so it is never left waiting for an answer
      isPaused: isPaused && !isDefined(stopReason),
      steps,
      modelId: registeredModel.modelId,
      totalCostInDollars,
      creditsUsedMicro: convertDollarsToCreditsMicro(totalCostInDollars),
      structuredOutputSteps,
    };
  }

  // a stop before the loop's first step ends rejects the stream's results, so a stopped turn reads the steps that finished
  private async readLoopResultOrThrow({
    turn,
    abortSignal,
  }: {
    turn: Pick<AgentTurn, 'stream' | 'getFinishedSteps'>;
    abortSignal: AbortSignal | undefined;
  }): Promise<{
    text: string;
    usage: LanguageModelUsage;
    steps: StepResult<ToolSet>[];
  }> {
    try {
      const [text, usage, steps, finishReason] = await Promise.all([
        turn.stream.text,
        turn.stream.usage,
        turn.stream.steps,
        turn.stream.finishReason,
      ]);

      if (finishReason === 'interrupted') {
        throw new AiException(
          AGENT_TURN_INTERRUPTED_ERROR.message,
          AiExceptionCode.STREAM_INTERRUPTED,
        );
      }

      return { text, usage, steps };
    } catch (error) {
      if (!abortSignal?.aborted) {
        throw error;
      }

      const steps = turn.getFinishedSteps();

      return {
        text: steps.map((step) => step.text).join(''),
        usage: steps.reduce(
          (usage, step) => mergeLanguageModelUsage(usage, step.usage),
          EMPTY_LANGUAGE_MODEL_USAGE,
        ),
        steps,
      };
    }
  }

  private async readSameRequestOutputOrThrow(
    turn: Pick<AgentTurn, 'stream'>,
  ): Promise<object> {
    let formatError: unknown;
    const output: unknown = await Promise.resolve(turn.stream.output).catch(
      (error: unknown) => {
        // only a reply that parses into no object is a format failure; anything else keeps its own cause
        if (
          NoObjectGeneratedError.isInstance(error) ||
          NoOutputGeneratedError.isInstance(error)
        ) {
          formatError = error;

          return undefined;
        }

        throw error;
      },
    );

    if (!isPlainObject(output)) {
      // the generation error keeps the text the model returned, which a failed parse is diagnosed from
      throw Object.assign(
        new AiException(
          'The model did not return an object matching the response format',
          AiExceptionCode.AGENT_EXECUTION_FAILED,
        ),
        { cause: formatError },
      );
    }

    return output;
  }

  private async buildAgentRegistryAccess({
    persona,
    workspaceId,
    threadId,
    executionContext: { authContext, actorMetadata },
    toolLoadingStrategy,
    toolsetOverride,
    canAskHumans,
    isReviewed,
  }: Pick<
    Required<ConfiguredAgentRunTurnInput>,
    | 'persona'
    | 'workspaceId'
    | 'executionContext'
    | 'toolLoadingStrategy'
    | 'canAskHumans'
    | 'isReviewed'
  > &
    Pick<
      AgentRunTurnInput,
      'threadId' | 'toolsetOverride'
    >): Promise<AgentRegistryAccess> {
    const runAuthContext =
      toolsetOverride?.authorization === 'caller'
        ? authContext
        : resolveAgentRunAuthContext({ persona, authContext });

    if (!isDefined(runAuthContext)) {
      return { type: 'none' };
    }

    const toolContext: ToolContext = {
      workspaceId,
      agentId: persona.agentId ?? undefined,
      threadId,
      authContext: runAuthContext,
      application: persona.application,
      actorMetadata,
      destructiveCallPolicy: canAskHumans
        ? 'PROPOSE'
        : isReviewed
          ? 'REFUSE'
          : 'ALLOW',
      excludedToolNames: new Set([
        ...OUTPUT_NAVIGATION_TOOL_NAMES,
        ...AGENT_RUN_EXCLUDED_TOOL_NAMES,
      ]),
      ...(isDefined(authContext) && isUserAuthContext(authContext)
        ? {
            userId: authContext.user.id,
            userWorkspaceId: authContext.userWorkspaceId,
          }
        : {}),
    };

    if (isDefined(toolsetOverride)) {
      return {
        type: 'allowlisted',
        toolContext,
        toolCategories: toolsetOverride.registryToolCategories,
        toolNames: toolsetOverride.registryToolNames,
      };
    }

    const { explicitObjectGrants, scope } = persona.permissions;

    if (!isDefined(explicitObjectGrants)) {
      return { type: 'none' };
    }

    const isScoped = isDefined(scope);

    // open-ended agents reach too many tools to send them all; a few granted ones are cheaper sent than learned
    return toolLoadingStrategy === 'lazy' && !isScoped
      ? {
          type: 'catalog',
          toolContext,
          categories: OPEN_ENDED_AGENT_REGISTRY_TOOL_CATEGORIES,
        }
      : {
          type: 'granted',
          toolContext,
          explicitObjectGrants,
          categories: PRELOADED_AGENT_REGISTRY_TOOL_CATEGORIES,
          isToolOffered: ({ name, category }) =>
            !isScoped ||
            category === ToolCategory.DATABASE_CRUD ||
            category === ToolCategory.LOGIC_FUNCTION ||
            category === ToolCategory.MCP ||
            SCOPED_AGENT_RUN_ACTION_TOOL_NAMES.has(name),
        };
  }
}
