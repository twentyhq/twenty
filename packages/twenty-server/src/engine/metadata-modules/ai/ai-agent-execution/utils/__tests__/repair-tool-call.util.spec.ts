import { generateText, InvalidToolInputError, TypeValidationError } from 'ai';
import { z } from 'zod';

import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { type AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { repairToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/repair-tool-call.util';

jest.mock('ai', () => ({
  ...jest.requireActual('ai'),
  generateText: jest.fn(),
}));

describe('repairToolCall', () => {
  it('passes a focused correction to the existing repair call without duplicating the submitted values', async () => {
    const schema = z.object({
      filter: z.string(),
      limit: z.number().positive('expected a positive integer'),
    });
    const input = { filter: 'private-filter', limit: 0 };
    const toolCall = {
      type: 'tool-call' as const,
      toolCallId: 'call',
      toolName: 'find_records',
      input: JSON.stringify(input),
    };
    const error = new InvalidToolInputError({
      toolName: toolCall.toolName,
      toolInput: toolCall.input,
      cause: new TypeValidationError({
        value: input,
        cause: schema.safeParse(input).error,
      }),
    });
    const repaired = { ...input, limit: 1 };

    jest.mocked(generateText).mockResolvedValueOnce({
      output: repaired,
    } as Awaited<ReturnType<typeof generateText>>);

    const call = await repairToolCall({
      toolCall,
      tools: { find_records: { inputSchema: schema } },
      inputSchema: () => schema,
      error,
      model: 'test-model',
      billingContext: {
        aiBillingService: {} as AiBillingService,
        isContentRecordingAllowed: false,
        modelId: 'test-model',
        workspaceId: 'workspace-id',
        spenders: {},
        operationType: UsageOperationType.AI_CHAT_TOKEN,
      },
    });

    expect(call).toEqual({ ...toolCall, input: JSON.stringify(repaired) });
    expect(generateText).toHaveBeenCalledTimes(1);
    const { prompt } = jest.mocked(generateText).mock.calls[0][0];

    expect(prompt).toContain('limit: expected a positive integer');
    expect(String(prompt).match(/private-filter/g)).toHaveLength(1);
  });
});
