import { Test } from '@nestjs/testing';

import { jsonSchema, tool } from 'ai';
import { MCP_APP_VIEW_ONLY_RESULT_META_KEY } from 'twenty-shared/application';

import { McpToolExecutorService } from 'src/engine/api/mcp/services/mcp-tool-executor.service';
import { type McpToolResultDelivery } from 'src/engine/api/mcp/types/mcp-tool-result-delivery.type';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';

const callTool = async ({
  result,
  resultDelivery,
}: {
  result: unknown;
  resultDelivery?: McpToolResultDelivery;
}) => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      McpToolExecutorService,
      {
        provide: MetricsService,
        useValue: { incrementCounterBy: jest.fn(), recordHistogram: jest.fn() },
      },
    ],
  }).compile();

  return moduleRef.get(McpToolExecutorService).handleToolCall({
    toolSet: {
      open_session: {
        ...tool({
          inputSchema: jsonSchema({ type: 'object' }),
          execute: async () => result,
        }),
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
      },
    },
    toolName: 'open_session',
    toolArguments: {},
    resultDelivery,
  });
};

describe('McpToolExecutorService.handleToolCall', () => {
  it('should give the model the result as text only by default', async () => {
    const callResult = await callTool({ result: { rows: 3 } });

    expect(callResult.content).toEqual([{ type: 'text', text: '{"rows":3}' }]);
    expect(callResult.structuredContent).toBeUndefined();
  });

  it('should give the result to both the model and the view', async () => {
    const callResult = await callTool({
      result: { rows: 3 },
      resultDelivery: 'modelAndView',
    });

    expect(callResult.content).toEqual([{ type: 'text', text: '{"rows":3}' }]);
    expect(callResult.structuredContent).toEqual({ rows: 3 });
  });

  it('should keep a result only the view reads out of the text and structured content', async () => {
    const callResult = await callTool({
      result: { token: 'secret-token' },
      resultDelivery: 'view',
    });

    expect(JSON.stringify(callResult.content)).not.toContain('secret-token');
    expect(callResult.structuredContent).toBeUndefined();
    expect(callResult._meta).toEqual({
      [MCP_APP_VIEW_ONLY_RESULT_META_KEY]: { token: 'secret-token' },
    });
  });

  it('should still describe a failure in the text content', async () => {
    const callResult = await callTool({
      result: { success: false, error: 'Front component not found' },
      resultDelivery: 'view',
    });

    expect(callResult.isError).toBe(true);
    expect(JSON.stringify(callResult.content)).toContain(
      'Front component not found',
    );
  });
});
