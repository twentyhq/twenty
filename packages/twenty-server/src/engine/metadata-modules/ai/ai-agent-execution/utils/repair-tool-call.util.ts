import { Logger } from '@nestjs/common';

import {
  InvalidToolInputError,
  type LanguageModel,
  type LanguageModelUsage,
  NoSuchToolError,
  Output,
  TypeValidationError,
  generateText,
} from 'ai';
import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { buildAiTelemetry } from 'src/engine/metadata-modules/ai/ai-models/utils/build-ai-telemetry.util';

const logger = new Logger('repairToolCall');

type ToolCall = {
  type: 'tool-call';
  toolCallId: string;
  toolName: string;
  input: string;
};

type RepairToolCallBillingContext = {
  aiBillingService: AiBillingService;
  isContentRecordingAllowed: boolean;
  modelId: string;
  workspaceId: string;
  spenders: UsageSpenders;
  operationType: UsageOperationType;
};

export const repairToolCall = async ({
  toolCall,
  tools,
  inputSchema,
  error,
  model,
  billingContext,
}: {
  toolCall: ToolCall;
  tools: Record<string, unknown>;
  inputSchema: (toolCall: { toolName: string }) => unknown;
  error: Error;
  model: LanguageModel;
  billingContext: RepairToolCallBillingContext;
}): Promise<ToolCall | null> => {
  if (NoSuchToolError.isInstance(error)) {
    return null;
  }

  const tool = tools[toolCall.toolName];

  if (!tool || typeof tool !== 'object' || !('inputSchema' in tool)) {
    return null;
  }

  const schema = inputSchema(toolCall);

  if (!schema || typeof schema !== 'object') {
    return null;
  }

  let usage: LanguageModelUsage | undefined;

  try {
    // The SDK rejects native tool inputs before dispatch. Its wrapper repeats the full input.
    const validationError =
      InvalidToolInputError.isInstance(error) &&
      TypeValidationError.isInstance(error.cause)
        ? error.cause.cause
        : undefined;
    const correction =
      validationError instanceof Error
        ? buildInvalidToolArgumentsOutput({
            toolName: toolCall.toolName,
            error: validationError,
          }).error
        : error.message;

    const result = await generateText({
      model,
      output: Output.object({ schema: schema as z.ZodTypeAny }),
      prompt: [
        `The AI model attempted to call the tool "${toolCall.toolName}" with invalid input.`,
        ``,
        `Input provided:`,
        JSON.stringify(toolCall.input, null, 2),
        ``,
        `Error encountered:`,
        correction,
        ``,
        `Please fix the input to exactly match the required schema.`,
        `Pay special attention to:`,
        `- Enum values must match exactly (e.g., "DescNullsLast" not "desc")`,
        `- Object structures must match the schema shape`,
        `- Array items must follow the specified format`,
      ].join('\n'),
      ...buildAiTelemetry({
        functionId: 'repair-tool-call',
        isContentRecordingAllowed: billingContext.isContentRecordingAllowed,
        workspaceId: billingContext.workspaceId,
        userWorkspaceId: billingContext.spenders.userWorkspaceId,
      }),
    });

    usage = result.usage;

    const repairedInput = result.output;

    if (repairedInput == null) {
      return null;
    }

    return {
      type: 'tool-call',
      toolCallId: toolCall.toolCallId,
      toolName: toolCall.toolName,
      input: JSON.stringify(repairedInput),
    };
  } catch {
    return null;
  } finally {
    if (isDefined(usage)) {
      void billingContext.aiBillingService
        .calculateAndBillUsage({
          modelId: billingContext.modelId,
          billingInput: { usage },
          workspaceId: billingContext.workspaceId,
          operationType: billingContext.operationType,
          spenders: billingContext.spenders,
        })
        .catch((error: unknown) =>
          logger.error(
            `Could not bill the repair of tool call ${toolCall.toolCallId} in workspace ${billingContext.workspaceId}`,
            error instanceof Error ? error.stack : error,
          ),
        );
    }
  }
};
