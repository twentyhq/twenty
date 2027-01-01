import { Injectable, Logger } from '@nestjs/common';

import { type Context, type ProviderOptions } from '@ai-sdk/provider-utils';
import {
  isStepCount,
  type ModelMessage,
  NoOutputGeneratedError,
  type OutputInterface,
  type StepResult,
  type StopCondition,
  streamText,
  type SystemModelMessage,
  type ToolSet,
} from 'ai';
import { isDefined, sortKeysDeeply } from 'twenty-shared/utils';

import { AI_LATENCY_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/ai-latency-ms-bucket-boundaries.constant';
import { TOOL_EXECUTION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/tool-execution-duration-ms-bucket-boundaries.constant';
import { TOOL_OUTPUT_TOKENS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/tool-output-tokens-bucket-boundaries.constant';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { estimateToolOutputTokens } from 'src/engine/core-modules/tool-provider/utils/estimate-tool-output-tokens.util';
import { getToolMetricName } from 'src/engine/core-modules/tool-provider/utils/get-tool-metric-name.util';
import { isFailedToolOutput } from 'src/engine/core-modules/tool-provider/utils/is-failed-tool-output.util';
import { resolveToolName } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name.util';
import { type UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { endsOnPausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/ends-on-pausing-tool-call.util';
import { AgentFilePartService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-file-part.service';
import {
  getCacheProviderOptions,
  getCallLevelProviderOptions,
  injectCacheBreakpoint,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/provider-options.util';
import { AGENT_CONFIG } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-config.constant';
import { repairToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/repair-tool-call.util';
import {
  AiBillingService,
  type WebSearchOperationType,
} from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { type StepDebitResult } from 'src/engine/metadata-modules/ai/ai-billing/types/step-debit-result.type';
import {
  AiModelRegistryService,
  type RegisteredAiModel,
} from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { type AiModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-config.type';
import { buildAiTelemetry } from 'src/engine/metadata-modules/ai/ai-models/utils/build-ai-telemetry.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  type AgentToolset,
  type AgentToolsetInput,
  AgentToolsetService,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-toolset.service';
import { AiModelConfigService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-config.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';
import { type NativeModelToolOptions } from 'src/engine/metadata-modules/ai/ai-models/types/native-model-tool-options.type';
import { getNativeModelCapabilities } from 'src/engine/metadata-modules/ai/ai-models/utils/get-native-model-capabilities.util';

// chat and agent runs report to their own metric keys, so existing dashboards keep their series
type AgentStepLoopMetricsScope = 'chat' | 'agent';

type AgentStepLoopOutput = OutputInterface<unknown, unknown, never>;

type ToolMetricKeys = {
  succeeded: MetricsKeys;
  failed: MetricsKeys;
  durationMs: MetricsKeys;
  outputTokens: MetricsKeys;
};

const METRICS_CONFIG_BY_SCOPE: Record<
  AgentStepLoopMetricsScope,
  {
    toolMetricKeys: ToolMetricKeys;
    stepTokensLogTag: string;
    recordsTurnMetrics: boolean;
  }
> = {
  chat: {
    toolMetricKeys: {
      succeeded: MetricsKeys.AiChatToolExecutionSucceeded,
      failed: MetricsKeys.AiChatToolExecutionFailed,
      durationMs: MetricsKeys.AiChatToolExecutionDurationMs,
      outputTokens: MetricsKeys.AiChatToolOutputTokens,
    },
    stepTokensLogTag: 'AI_CHAT_TOKENS',
    recordsTurnMetrics: true,
  },
  agent: {
    toolMetricKeys: {
      succeeded: MetricsKeys.WorkflowAgentToolExecutionSucceeded,
      failed: MetricsKeys.WorkflowAgentToolExecutionFailed,
      durationMs: MetricsKeys.WorkflowAgentToolExecutionDurationMs,
      outputTokens: MetricsKeys.WorkflowAgentToolOutputTokens,
    },
    stepTokensLogTag: 'AI_AGENT_TOKENS',
    recordsTurnMetrics: false,
  },
};

export type AgentStepLoopInput = {
  registeredModel: RegisteredAiModel;
  modelConfig: Pick<AiModelConfig, 'sdkPackage' | 'modelFamily' | 'modalities'>;
  systemPrompt: string;
  contextMessages?: SystemModelMessage[];
  messages: ModelMessage[];
  tools: ToolSet;
  toolChoice?: 'auto' | 'required';
  output?: AgentStepLoopOutput;
  abortSignal?: AbortSignal;
  offeredPausingToolNames: string[];
  shouldStopAfterStep?: StopCondition<ToolSet>;
  billing: {
    workspaceId: string;
    operationType: UsageOperationType;
    webSearchOperationType: WebSearchOperationType;
    spenders: UsageSpenders;
  };
  onUserCreditsExhausted?: (notice: {
    renewsAt: Date;
    isFallingBackToWorkspaceCredits: boolean;
  }) => Promise<void>;
  telemetry: Parameters<typeof buildAiTelemetry>[0];
  providerOptions?: ProviderOptions;
  streamRetries?: number;
  beforeStep?: () => Promise<unknown>;
  metricsScope: AgentStepLoopMetricsScope;
  onError?: (error: unknown) => void;
};

type AgentStepLoop = {
  stream: ReturnType<typeof streamText<ToolSet, Context, AgentStepLoopOutput>>;
  getStopReason: () => StepDebitResult['stopReason'];
  getFinishedSteps: () => StepResult<ToolSet>[];
};

const sumSteps = ({
  steps,
  read,
}: {
  steps: StepResult<ToolSet>[];
  read: (usage: StepResult<ToolSet>['usage']) => number | undefined;
}): number => steps.reduce((total, { usage }) => total + (read(usage) ?? 0), 0);

const isExpectedLoopEnd = (error: unknown): boolean =>
  (error instanceof Error && error.name === 'AbortError') ||
  (error instanceof AiException &&
    error.code === AiExceptionCode.STREAM_INTERRUPTED) ||
  NoOutputGeneratedError.isInstance(error);

type AgentTurnContext = Pick<
  AgentStepLoopInput,
  'systemPrompt' | 'contextMessages' | 'messages'
>;

type AgentTurnInput = Omit<
  AgentStepLoopInput,
  | 'registeredModel'
  | 'modelConfig'
  | 'systemPrompt'
  | 'contextMessages'
  | 'messages'
  | 'tools'
  | 'offeredPausingToolNames'
  | 'providerOptions'
  | 'telemetry'
> & {
  workspace: WorkspaceEntity;
  telemetry: Omit<AgentStepLoopInput['telemetry'], 'isContentRecordingAllowed'>;
  modelId: string;
  // the model's own native tools when nativeToolOptions is absent
  toolset: Omit<
    AgentToolsetInput,
    'registeredModel' | 'nativeToolOptions' | 'aiDataPolicy'
  > & {
    nativeToolOptions?: NativeModelToolOptions;
  };
  buildContext: (turn: {
    registeredModel: RegisteredAiModel;
    modelConfig: AiModelConfig;
    toolset: AgentToolset;
  }) => Promise<AgentTurnContext>;
  promptCacheKey: string;
  shouldIncludeReasoningSummary?: boolean;
};

export type AgentTurn = AgentStepLoop & {
  isContentRecordingAllowed: boolean;
  registeredModel: RegisteredAiModel;
  modelConfig: AiModelConfig;
  toolset: AgentToolset;
};

@Injectable()
export class AgentTurnService {
  private readonly logger = new Logger(AgentTurnService.name);

  constructor(
    private readonly aiModelRegistryService: AiModelRegistryService,
    private readonly aiModelConfigService: AiModelConfigService,
    private readonly agentToolsetService: AgentToolsetService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
    private readonly aiBillingService: AiBillingService,
    private readonly metricsService: MetricsService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly agentFilePartService: AgentFilePartService,
  ) {}

  async start({
    workspace,
    modelId,
    toolset: toolsetInput,
    buildContext,
    promptCacheKey,
    shouldIncludeReasoningSummary = false,
    telemetry,
    ...loopInput
  }: AgentTurnInput): Promise<AgentTurn> {
    const aiDataPolicy =
      await this.workspaceAiDataPolicyService.getEffectiveAiDataPolicy(
        workspace,
      );
    const isContentRecordingAllowed =
      await this.workspaceAiDataPolicyService.isContentRecordingAllowed(
        workspace,
      );

    this.aiModelRegistryService.validateModelAvailabilityOrThrow({
      modelId,
      aiDataPolicy,
    });

    const registeredModel = this.aiModelRegistryService.resolveModelForAgent(
      { modelId },
      {
        ...workspace,
        effectiveAiDataPolicy: aiDataPolicy,
        arePremiumModelsAllowed:
          await this.aiBillingService.arePremiumModelsAllowed(workspace.id),
      },
    );
    const modelConfig = this.aiModelRegistryService.getEffectiveModelConfig(
      registeredModel.modelId,
    );
    const nativeCapabilities = getNativeModelCapabilities(
      registeredModel.sdkPackage,
    );

    const toolset = await this.agentToolsetService.build({
      ...toolsetInput,
      registeredModel,
      aiDataPolicy,
      nativeToolOptions: toolsetInput.nativeToolOptions ?? {
        webSearch: nativeCapabilities?.webSearch ?? false,
        twitterSearch: nativeCapabilities?.twitterSearch ?? false,
      },
    });

    const { systemPrompt, contextMessages, messages } = await buildContext({
      registeredModel,
      modelConfig,
      toolset,
    });

    this.logger.log(
      `Starting ${loopInput.metricsScope} turn with model ${registeredModel.modelId}, ${Object.keys(toolset.tools).length} tools`,
    );

    const stepLoop = this.startStepLoop({
      ...loopInput,
      telemetry: { ...telemetry, isContentRecordingAllowed },
      registeredModel,
      modelConfig,
      systemPrompt,
      contextMessages,
      messages,
      tools: toolset.tools,
      offeredPausingToolNames: toolset.offeredPausingToolNames,
      providerOptions: getCallLevelProviderOptions({
        sdkPackage: registeredModel.sdkPackage,
        providerOptions: this.aiModelConfigService.getReasoningProviderOptions(
          registeredModel,
          { shouldIncludeReasoningSummary },
        ),
        promptCacheKey,
      }),
    });

    return {
      ...stepLoop,
      isContentRecordingAllowed,
      registeredModel,
      modelConfig,
      toolset,
    };
  }

  private startStepLoop({
    registeredModel,
    modelConfig,
    systemPrompt,
    contextMessages = [],
    messages,
    tools,
    toolChoice = 'auto',
    output,
    abortSignal,
    offeredPausingToolNames,
    shouldStopAfterStep,
    billing,
    telemetry,
    providerOptions,
    streamRetries,
    beforeStep,
    metricsScope,
    onError,
    onUserCreditsExhausted,
  }: AgentStepLoopInput): AgentStepLoop {
    const { toolMetricKeys, stepTokensLogTag, recordsTurnMetrics } =
      METRICS_CONFIG_BY_SCOPE[metricsScope];
    const modelAttributes = { model: registeredModel.modelId };
    const finishedSteps: StepResult<ToolSet>[] = [];
    const startedAt = performance.now();
    let stopReason: StepDebitResult['stopReason'] = null;
    let userCreditsUsedMicro = 0;
    let stepStartedAt = startedAt;
    let isUsageRecorded = false;
    let isFirstTokenRecorded = !recordsTurnMetrics;
    const {
      model: modelWithFileDelivery,
      prepareFileParts,
      downloadFiles,
    } = this.agentFilePartService.createFileDelivery({
      model: registeredModel.model,
      modelConfig,
      modelId: registeredModel.modelId,
      workspaceId: billing.workspaceId,
      operationType: billing.operationType,
      spenders: billing.spenders,
    });

    const notifyUserCreditsCrossing = async (debit: StepDebitResult) => {
      if (
        isDefined(debit.userAllowanceExhaustedUntil) &&
        debit.userCreditsUsedMicro > 0
      ) {
        await onUserCreditsExhausted?.({
          renewsAt: debit.userAllowanceExhaustedUntil,
          isFallingBackToWorkspaceCredits: debit.stopReason === null,
        });
      }
    };

    // credits were taken step by step; the run's usage is recorded once, however it ends
    const recordUsage = async (steps: StepResult<ToolSet>[]) => {
      if (isUsageRecorded) {
        return;
      }

      isUsageRecorded = true;

      const webSearchDebit = await this.aiBillingService.recordStepsUsage({
        modelId: registeredModel.modelId,
        steps,
        ...billing,
        userCreditsUsedMicro,
      });

      if (isDefined(webSearchDebit) && stopReason !== 'userAllowance') {
        await notifyUserCreditsCrossing(webSearchDebit);
      }

      if (!recordsTurnMetrics) {
        return;
      }

      for (const [key, amount] of [
        [
          MetricsKeys.AiChatInputTokens,
          sumSteps({
            steps,
            read: (usage) => usage.inputTokens,
          }),
        ],
        [
          MetricsKeys.AiChatOutputTokens,
          sumSteps({
            steps,
            read: (usage) => usage.outputTokens,
          }),
        ],
        [
          MetricsKeys.AiChatCacheReadTokens,
          sumSteps({
            steps,
            read: (usage) => usage.inputTokenDetails?.cacheReadTokens,
          }),
        ],
        [
          MetricsKeys.AiChatCacheWriteTokens,
          sumSteps({
            steps,
            read: (usage) => usage.inputTokenDetails?.cacheWriteTokens,
          }),
        ],
      ] as const) {
        this.metricsService.incrementCounterBy({
          key,
          amount,
          attributes: modelAttributes,
        });
      }

      this.metricsService.recordHistogram({
        key: MetricsKeys.AiChatTurnLatencyMs,
        value: performance.now() - startedAt,
        unit: 'ms',
        attributes: modelAttributes,
        bucketBoundaries: AI_LATENCY_MS_BUCKET_BOUNDARIES,
      });
    };

    const systemMessage: SystemModelMessage = {
      role: 'system',
      content: systemPrompt,
      providerOptions: getCacheProviderOptions(modelConfig),
    };

    const stream = streamText<ToolSet, Context, AgentStepLoopOutput>({
      model: modelWithFileDelivery,
      instructions: [systemMessage, ...contextMessages],
      messages,
      tools,
      toolChoice,
      output,
      abortSignal,
      streamRetries,
      stopWhen: async (step) =>
        isDefined(stopReason) ||
        endsOnPausingToolCall({
          steps: step.steps,
          offeredToolNames: offeredPausingToolNames,
        }) ||
        (await isStepCount(AGENT_CONFIG.MAX_STEPS)(step)) ||
        (await (shouldStopAfterStep?.(step) ?? false)),
      ...buildAiTelemetry(telemetry),
      providerOptions,
      experimental_download: downloadFiles,
      // keys are sorted and the last message carries the cache point, so the prompt prefix stays cacheable
      prepareStep: async ({ initialMessages, responseMessages }) => {
        await beforeStep?.();
        stepStartedAt = performance.now();

        return {
          messages: injectCacheBreakpoint(
            await prepareFileParts(
              [...initialMessages, ...responseMessages].map(sortKeysDeeply),
            ),
            modelConfig,
          ),
        };
      },
      onChunk: ({ chunk }) => {
        if (
          isFirstTokenRecorded ||
          (chunk.type !== 'text-delta' && chunk.type !== 'tool-call')
        ) {
          return;
        }

        isFirstTokenRecorded = true;
        this.metricsService.recordHistogram({
          key: MetricsKeys.AiChatTtftMs,
          value: performance.now() - startedAt,
          unit: 'ms',
          attributes: modelAttributes,
          bucketBoundaries: AI_LATENCY_MS_BUCKET_BOUNDARIES,
        });
      },
      onError: onError ? ({ error }) => onError(error) : undefined,
      onToolExecutionEnd: (event) => {
        this.metricsService.recordHistogram({
          key: toolMetricKeys.durationMs,
          value: event.toolExecutionMs,
          unit: 'ms',
          attributes: {
            ...modelAttributes,
            tool: getToolMetricName(event.toolCall.toolName),
          },
          bucketBoundaries: TOOL_EXECUTION_DURATION_MS_BUCKET_BOUNDARIES,
        });
      },
      onStepEnd: async (step) => {
        finishedSteps.push(step);

        if (recordsTurnMetrics) {
          this.metricsService.recordHistogram({
            key: MetricsKeys.AiChatStepLatencyMs,
            value: performance.now() - stepStartedAt,
            unit: 'ms',
            attributes: modelAttributes,
            bucketBoundaries: AI_LATENCY_MS_BUCKET_BOUNDARIES,
          });
        }

        const stepDebit =
          await this.aiBillingService.decrementAndCheckAvailableCredits({
            modelId: registeredModel.modelId,
            billingInput: { usage: step.usage },
            workspaceId: billing.workspaceId,
            operationType: billing.operationType,
            spenders: billing.spenders,
          });

        stopReason ??= stepDebit.stopReason;
        userCreditsUsedMicro += stepDebit.userCreditsUsedMicro;

        await notifyUserCreditsCrossing(stepDebit);

        this.logStepTokens({
          step,
          stepTokensLogTag,
          stepIndex: finishedSteps.length,
        });
        this.recordToolResultMetrics({ step, toolMetricKeys, modelAttributes });
      },
      onAbort: ({ steps }) => recordUsage(steps),
      repairToolCall: ({
        toolCall,
        tools: toolsForRepair,
        inputSchema,
        error,
      }) =>
        repairToolCall({
          toolCall,
          tools: toolsForRepair,
          inputSchema,
          error,
          model: registeredModel.model,
          billingContext: {
            aiBillingService: this.aiBillingService,
            isContentRecordingAllowed: telemetry.isContentRecordingAllowed,
            modelId: registeredModel.modelId,
            workspaceId: billing.workspaceId,
            spenders: billing.spenders,
            operationType: billing.operationType,
          },
        }),
    });

    Promise.all([stream.usage, stream.steps])
      .then(
        ([, steps]) => steps,
        (error) => {
          if (!isExpectedLoopEnd(error)) {
            this.exceptionHandlerService.captureExceptions([error]);
          }

          return [...finishedSteps];
        },
      )
      .then(recordUsage)
      .catch((error) =>
        this.exceptionHandlerService.captureExceptions([error]),
      );

    return {
      stream,
      getStopReason: () => stopReason,
      getFinishedSteps: () => [...finishedSteps],
    };
  }

  private logStepTokens({
    step,
    stepTokensLogTag,
    stepIndex,
  }: {
    step: StepResult<ToolSet>;
    stepTokensLogTag: string;
    stepIndex: number;
  }): void {
    this.logger.log(
      `[${stepTokensLogTag}] step #${stepIndex} — ` +
        `toolCallIds=[${step.toolCalls.map((toolCall) => toolCall.toolCallId).join(', ')}]: ` +
        `outputTokens=${step.usage.outputTokens ?? 0}, ` +
        `reasoningTokens=${step.usage.outputTokenDetails?.reasoningTokens ?? 0}, ` +
        `inputTokens(fullContext)=${step.usage.inputTokens ?? 0}, ` +
        `cacheReadTokens=${step.usage.inputTokenDetails?.cacheReadTokens ?? 0}, ` +
        `cacheWriteTokens=${step.usage.inputTokenDetails?.cacheWriteTokens ?? 0}, ` +
        `totalTokens=${step.usage.totalTokens ?? 0}`,
    );
  }

  private recordToolResultMetrics({
    step,
    toolMetricKeys,
    modelAttributes,
  }: {
    step: StepResult<ToolSet>;
    toolMetricKeys: ToolMetricKeys;
    modelAttributes: { model: string };
  }): void {
    for (const part of step.content) {
      if (part.type !== 'tool-result' && part.type !== 'tool-error') {
        continue;
      }

      const succeeded =
        part.type === 'tool-result' && !isFailedToolOutput(part.output);

      const attributes = {
        ...modelAttributes,
        tool: getToolMetricName(resolveToolName(part)),
      };

      this.metricsService.incrementCounterBy({
        key: succeeded ? toolMetricKeys.succeeded : toolMetricKeys.failed,
        amount: 1,
        attributes,
      });

      this.metricsService.recordHistogram({
        key: toolMetricKeys.outputTokens,
        value: estimateToolOutputTokens(
          part.type === 'tool-result' ? part.output : part.error,
        ),
        unit: 'token',
        attributes,
        bucketBoundaries: TOOL_OUTPUT_TOKENS_BUCKET_BOUNDARIES,
      });
    }
  }
}
