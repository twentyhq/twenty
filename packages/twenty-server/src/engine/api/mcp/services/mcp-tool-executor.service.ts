import { Injectable } from '@nestjs/common';

import { type McpUiToolMeta } from '@modelcontextprotocol/ext-apps';
import {
  type CallToolResult,
  type ImageContent,
  type JSONObject,
  type ListToolsResult,
  type TextContent,
  type Tool,
} from '@modelcontextprotocol/server';
import { isString } from '@sniptt/guards';
import { asSchema, type ToolExecuteFunction } from 'ai';
import { MCP_APP_VIEW_ONLY_RESULT_META_KEY } from 'twenty-shared/application';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { FileTextExtractionException } from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { FileTextExtractionService } from 'src/engine/core-modules/file-text-extraction/services/file-text-extraction.service';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { TOOL_EXECUTION_DURATION_MS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/tool-execution-duration-ms-bucket-boundaries.constant';
import { TOOL_OUTPUT_TOKENS_BUCKET_BOUNDARIES } from 'src/engine/core-modules/metrics/constants/tool-output-tokens-bucket-boundaries.constant';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { estimateToolOutputTokens } from 'src/engine/core-modules/tool-provider/utils/estimate-tool-output-tokens.util';
import { getToolMetricName } from 'src/engine/core-modules/tool-provider/utils/get-tool-metric-name.util';
import { isFailedToolOutput } from 'src/engine/core-modules/tool-provider/utils/is-failed-tool-output.util';
import { resolveToolName } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name.util';
import { humanizeToolName } from 'src/engine/core-modules/tool-provider/utils/humanize-tool-name.util';
import { type ModelInputFile } from 'src/engine/core-modules/tool/types/model-input-file.type';
import { getModelInputFile } from 'src/engine/core-modules/tool/utils/get-model-input-file.util';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

import { MCP_MAX_IMAGE_SIZE_BYTES } from 'src/engine/api/mcp/constants/mcp-max-image-size-bytes.constant';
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
    private readonly fileTextExtractionService: FileTextExtractionService,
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

      const modelInputFileContent = await this.readModelInputFile({
        result,
        workspaceId,
      });

      return {
        content: [
          {
            type: 'text',
            text: isViewOnly
              ? VIEW_ONLY_TOOL_RESULT_TEXT
              : JSON.stringify(result),
          },
          ...(isDefined(modelInputFileContent) ? [modelInputFileContent] : []),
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

  private async readModelInputFile({
    result,
    workspaceId,
  }: {
    result: unknown;
    workspaceId: string;
  }): Promise<ImageContent | TextContent | undefined> {
    const modelInputFile = getModelInputFile(result);

    if (!isDefined(modelInputFile)) {
      return undefined;
    }

    const file = await this.fileService.getFileBySignedUrl({
      fileUrl: modelInputFile.url,
      workspaceId,
    });

    // MCP clients only pass text and images to the model, so other files reach it as their text
    if (isDefined(file) && !modelInputFile.mediaType.startsWith('image/')) {
      return this.readModelInputFileText({ file, modelInputFile, workspaceId });
    }

    if (isDefined(file) && file.size > MCP_MAX_IMAGE_SIZE_BYTES) {
      return {
        type: 'text',
        text: `${modelInputFile.filename} is larger than ${MCP_MAX_IMAGE_SIZE_BYTES / 1024 / 1024}MB, so it could not be attached.`,
      };
    }

    const fileStream = isDefined(file)
      ? await this.fileService.getFileStream({ file, workspaceId })
      : null;

    if (!isDefined(fileStream)) {
      return {
        type: 'text',
        text: `${modelInputFile.filename} could not be loaded.`,
      };
    }

    const buffer = await streamToBuffer(fileStream.stream);

    return {
      type: 'image',
      data: buffer.toString('base64'),
      mimeType: fileStream.mimeType,
    };
  }

  private async readModelInputFileText({
    file,
    modelInputFile,
    workspaceId,
  }: {
    file: FileEntity;
    modelInputFile: Pick<ModelInputFile, 'filename' | 'textOffset'>;
    workspaceId: string;
  }): Promise<TextContent> {
    try {
      const { text, nextOffset } =
        await this.fileTextExtractionService.extractFileTextPart({
          file,
          workspaceId,
          offset: modelInputFile.textOffset,
        });

      return {
        type: 'text',
        text: isDefined(nextOffset)
          ? `${text}\n\n[${modelInputFile.filename} continues: call read_file again with offset ${nextOffset}]`
          : text,
      };
    } catch (error) {
      if (!(error instanceof FileTextExtractionException)) {
        throw error;
      }

      return {
        type: 'text',
        text: `The text of ${modelInputFile.filename} could not be read: ${error.message}`,
      };
    }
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
