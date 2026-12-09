import { Injectable } from '@nestjs/common';

import { type McpUiToolMeta } from '@modelcontextprotocol/ext-apps';
import {
  type CallToolResult,
  type ImageContent,
  type JSONObject,
  type ListToolsResult,
  type Tool,
} from '@modelcontextprotocol/server';
import { isString } from '@sniptt/guards';
import { asSchema, type ToolExecuteFunction } from 'ai';
import { MCP_APP_VIEW_ONLY_RESULT_META_KEY } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { extractFileIdFromUrl } from 'src/engine/core-modules/file/files-field/utils/extract-file-id-from-url.util';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { TOOL_EXECUTION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/tool-execution-duration-ms-bucket-boundaries.constant';
import { TOOL_OUTPUT_TOKENS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/tool-output-tokens-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { estimateToolOutputTokens } from 'src/engine/core-modules/tool-provider/utils/estimate-tool-output-tokens.util';
import { getToolMetricName } from 'src/engine/core-modules/tool-provider/utils/get-tool-metric-name.util';
import { isFailedToolOutput } from 'src/engine/core-modules/tool-provider/utils/is-failed-tool-output.util';
import { resolveToolName } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name.util';
import { humanizeToolName } from 'src/engine/core-modules/tool-provider/utils/tool-set-to-descriptors.util';
import { getModelInputFile } from 'src/engine/core-modules/tool/utils/get-model-input-file.util';

import {
  McpException,
  McpExceptionCode,
} from 'src/engine/api/mcp/exceptions/mcp.exception';
import { type McpToolSet } from 'src/engine/api/mcp/types/mcp-tool-set.type';

const VIEW_ONLY_TOOL_RESULT_TEXT = 'Result delivered to the view';

@Injectable()
export class McpToolExecutorService {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly fileService: FileService,
  ) {}

  async handleToolCall({
    toolSet,
    toolName,
    toolArguments,
    workspaceId,
    uiMeta,
    notifyToolCallStarted,
  }: {
    toolSet: McpToolSet;
    toolName: string;
    toolArguments: Record<string, unknown> | undefined;
    workspaceId: string;
    uiMeta?: McpUiToolMeta;
    notifyToolCallStarted?: () => Promise<void>;
  }): Promise<CallToolResult> {
    const tool = toolSet[toolName];

    if (!isDefined(tool) || !isDefined(tool.execute)) {
      throw new McpException(
        `Unknown tool: ${toolName}`,
        McpExceptionCode.INVALID_PARAMS,
      );
    }

    await notifyToolCallStarted?.();

    const metricToolName = getToolMetricName(
      resolveToolName({
        toolName,
        input: toolArguments,
      }),
    );

    const executionStartedAt = performance.now();

    try {
      // ToolSet widens execute to a union no argument satisfies
      const execute = tool.execute as ToolExecuteFunction<
        unknown,
        unknown,
        undefined
      >;
      const result = await execute(toolArguments, {
        toolCallId: '1',
        messages: [],
        context: undefined,
      });

      const succeeded = !isFailedToolOutput(result);

      this.recordToolExecutionMetrics({
        metricToolName,
        executionStartedAt,
        succeeded,
      });

      this.metricsService.recordHistogram({
        key: MetricsKeys.McpToolOutputTokens,
        value: estimateToolOutputTokens(result),
        unit: 'token',
        attributes: { tool: metricToolName },
        bucketBoundaries: TOOL_OUTPUT_TOKENS_BUCKET_BOUNDARIES,
      });

      const viewContent =
        isDefined(uiMeta) && isPlainObject(result) ? result : undefined;

      // An app-only tool's result can carry credentials, so it goes in _meta, which hosts keep from the model
      const isViewOnly =
        !(uiMeta?.visibility?.includes('model') ?? true) &&
        succeeded &&
        isDefined(viewContent);

      const image = await this.readModelInputImage({ result, workspaceId });

      return {
        content: [
          {
            type: 'text',
            text: isViewOnly
              ? VIEW_ONLY_TOOL_RESULT_TEXT
              : JSON.stringify(result),
          },
          ...(isDefined(image) ? [image] : []),
        ],
        ...(isViewOnly
          ? { _meta: { [MCP_APP_VIEW_ONLY_RESULT_META_KEY]: viewContent } }
          : isDefined(viewContent)
            ? { structuredContent: viewContent }
            : {}),
        isError: !succeeded,
      };
    } catch (executionError) {
      this.recordToolExecutionMetrics({
        metricToolName,
        executionStartedAt,
        succeeded: false,
      });

      return {
        content: [
          {
            type: 'text',
            text:
              executionError instanceof Error
                ? executionError.message
                : 'Tool execution failed',
          },
        ],
        isError: true,
      };
    }
  }

  private async readModelInputImage({
    result,
    workspaceId,
  }: {
    result: unknown;
    workspaceId: string;
  }): Promise<ImageContent | undefined> {
    const modelInputFile = getModelInputFile(result);

    if (
      !isDefined(modelInputFile) ||
      !modelInputFile.mediaType.startsWith('image/')
    ) {
      return undefined;
    }

    const fileId = extractFileIdFromUrl(
      modelInputFile.url,
      FileFolder.FilesField,
    );

    if (!isDefined(fileId)) {
      return undefined;
    }

    const fileContent = await this.fileService.getFileContentById({
      fileId,
      workspaceId,
      fileFolder: FileFolder.FilesField,
    });

    if (!isDefined(fileContent)) {
      return undefined;
    }

    return {
      type: 'image',
      data: fileContent.buffer.toString('base64'),
      mimeType: fileContent.mimeType,
    };
  }

  async handleToolsListing(toolSet: McpToolSet): Promise<ListToolsResult> {
    const tools = await Promise.all(
      Object.entries(toolSet)
        .filter(([, tool]) => isDefined(tool.inputSchema))
        .map(async ([name, tool]): Promise<Tool> => {
          const title = tool.title ?? humanizeToolName(name);

          return {
            name,
            // Directory reviews (Claude) require a title without saying which of the two fields they read
            title,
            // AI SDK v7 also allows a description resolver, which MCP clients cannot call
            description: isString(tool.description)
              ? tool.description
              : undefined,
            inputSchema: {
              // The AI SDK's JSONSchema7 type does not declare what it is at runtime: plain JSON
              ...((await asSchema(tool.inputSchema).jsonSchema) as JSONObject),
              type: 'object',
            },
            annotations: { ...tool.annotations, title },
            _meta: tool._meta,
          };
        }),
    );

    return { tools };
  }

  private recordToolExecutionMetrics({
    metricToolName,
    executionStartedAt,
    succeeded,
  }: {
    metricToolName: string;
    executionStartedAt: number;
    succeeded: boolean;
  }) {
    this.metricsService.recordHistogram({
      key: MetricsKeys.McpToolExecutionDurationMs,
      value: performance.now() - executionStartedAt,
      unit: 'ms',
      attributes: { tool: metricToolName },
      bucketBoundaries: TOOL_EXECUTION_DURATION_MS_BUCKET_BOUNDARIES,
    });

    this.metricsService.incrementCounterBy({
      key: succeeded
        ? MetricsKeys.McpToolExecutionSucceeded
        : MetricsKeys.McpToolExecutionFailed,
      amount: 1,
      attributes: { tool: metricToolName },
    });
  }
}
