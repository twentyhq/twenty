import { Injectable, Logger } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { isObject } from 'class-validator';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { MAX_INLINE_TOOL_OUTPUT_BYTES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-inline-tool-output-bytes.constant';
import { OUTPUT_NAVIGATION_TOOL_NAMES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/output-navigation-tool-names.constant';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { formatBytes } from 'src/engine/core-modules/tool/utils/format-bytes.util';
import { jsonPreview } from 'src/engine/core-modules/tool/utils/json-preview.util';
import { truncateHeadTail } from 'src/engine/core-modules/tool/utils/truncate-head-tail.util';

type SpillContext = {
  workspaceId: string;
};

type SpillOptions = {
  toolName: string;
  isReadOnly: boolean;
};

const OUTPUT_NAVIGATION_TOOL_NAME_SET = new Set<string>(
  OUTPUT_NAVIGATION_TOOL_NAMES,
);

const MAX_OUTCOME_FIELD_BYTES = 1024;

const truncateInlineText = (
  text: string,
  maxBytes = MAX_OUTCOME_FIELD_BYTES,
  guidance = 'Only part of this message is shown.',
) => {
  // Escape sequences count toward the model-visible budget. Leave room for the truncation marker.
  for (let budget = maxBytes; budget >= 256; budget = Math.floor(budget / 2)) {
    const fragment = truncateHeadTail({ text, maxBytes: budget, guidance });

    if (Buffer.byteLength(JSON.stringify(fragment)) <= maxBytes) {
      return fragment;
    }
  }

  return '…';
};

const getInlineOutcome = (output: ToolOutput): ToolOutput => {
  const { warnings, modelInputFile } = output;

  return {
    success: output.success,
    message: truncateInlineText(output.message ?? ''),
    error: isDefined(output.error)
      ? truncateInlineText(output.error)
      : undefined,
    warnings:
      isDefined(warnings) &&
      Buffer.byteLength(JSON.stringify(warnings)) > MAX_OUTCOME_FIELD_BYTES
        ? [truncateInlineText(warnings.join('\n'))]
        : warnings,
    modelInputFile: isDefined(modelInputFile)
      ? {
          ...modelInputFile,
          filename: truncateInlineText(modelInputFile.filename),
        }
      : undefined,
    status: output.status,
  };
};

@Injectable()
export class ToolOutputSpillService {
  private readonly logger = new Logger(ToolOutputSpillService.name);

  constructor(
    private readonly fileStorageService: FileStorageService,
    private readonly applicationService: ApplicationService,
  ) {}

  async spillIfTooLarge(
    output: ToolOutput,
    { workspaceId }: SpillContext,
    options: SpillOptions,
  ): Promise<ToolOutput> {
    if (!isDefined(output) || !isObject(output)) {
      return output;
    }

    let serialized: string | undefined;

    try {
      serialized = JSON.stringify(output);
    } catch {
      return output;
    }

    if (!isDefined(serialized)) {
      return output;
    }

    const sizeBytes = Buffer.byteLength(serialized);

    if (sizeBytes <= MAX_INLINE_TOOL_OUTPUT_BYTES) {
      return output;
    }

    const outcome = getInlineOutcome(output);

    if (OUTPUT_NAVIGATION_TOOL_NAME_SET.has(options.toolName)) {
      return this.buildTruncatedInlineOutput(
        outcome,
        serialized,
        sizeBytes,
        options.toolName === 'extract_json_paths'
          ? 'Read fewer paths or use array slices, smaller maxItems or lower maxDepth on the same file.'
          : 'Narrow the pattern, lower maxMatches or contextChars, or page with offset on the same file.',
      );
    }

    try {
      const preview = jsonPreview(output);
      const fileId = v4();
      const filename = `tool-output-${options.toolName}-${fileId}.json`;

      const { workspaceCustomFlatApplication } =
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspaceId },
        );

      const savedFile = await this.fileStorageService.writeFile({
        sourceFile: Buffer.from(serialized),
        fileFolder: FileFolder.AgentChat,
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceId,
        resourcePath: `tool-output-spill/${fileId}.json`,
        fileId,
        settings: {
          isTemporaryFile: false,
          toDelete: false,
        },
      });

      const hint = `Full output (${formatBytes(sizeBytes)}) saved. To read it, use learn_tools then execute_tool with extract_json_paths (JSON) or search_output (text) and outputRef.fileId. Any preview is partial.`;
      const stored = {
        ...outcome,
        result: {
          spilled: true,
          outputRef: {
            fileId: savedFile.id,
            filename,
          },
          hint,
        },
      };
      const withPreview = { ...stored, result: { ...stored.result, preview } };

      return Buffer.byteLength(JSON.stringify(withPreview)) <=
        MAX_INLINE_TOOL_OUTPUT_BYTES
        ? withPreview
        : stored;
    } catch (error) {
      this.logger.warn(
        `Failed to spill large output for "${options.toolName}"; returning truncated output inline.`,
        error,
      );

      const guidance = options.isReadOnly
        ? 'If more detail is needed, narrow the read or request a smaller page.'
        : 'Verify with a read if needed. Do not repeat a write to recover its output.';

      return this.buildTruncatedInlineOutput(
        {
          ...outcome,
          warnings: [
            ...(outcome.warnings ?? []),
            `Could not save the full output. ${guidance}`,
          ],
        },
        serialized,
        sizeBytes,
        'Full output unavailable.',
      );
    }
  }

  private buildTruncatedInlineOutput(
    outcome: ToolOutput,
    serialized: string,
    sizeBytes: number,
    guidance: string,
  ): ToolOutput {
    const truncated = {
      ...outcome,
      result: {
        truncated: true,
        originalSizeBytes: sizeBytes,
        content: '',
      },
    };
    const available =
      MAX_INLINE_TOOL_OUTPUT_BYTES -
      Buffer.byteLength(JSON.stringify(truncated));

    truncated.result.content = truncateInlineText(
      serialized,
      available,
      guidance,
    );

    return truncated;
  }
}
