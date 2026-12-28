import { Injectable } from '@nestjs/common';

import { isAxiosError } from 'axios';

import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import {
  type SearchHelpCenterInput,
  SearchHelpCenterInputZodSchema,
} from 'src/engine/core-modules/tool/tools/search-help-center-tool/search-help-center-tool.schema';
import { buildHelpCenterErrorDetail } from 'src/engine/core-modules/tool/tools/search-help-center-tool/utils/build-help-center-error-detail.util';
import { extractHelpCenterResults } from 'src/engine/core-modules/tool/tools/search-help-center-tool/utils/extract-help-center-results.util';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';

const HELP_CENTER_MCP_URL = 'https://docs.twenty.com/mcp';
const HELP_CENTER_MCP_SEARCH_TOOL_NAME = 'search_twenty_documentation';
const HELP_CENTER_REQUEST_TIMEOUT_MS = 10_000;
const HELP_CENTER_REQUEST_RETRIES = 2;

const MISSING_DOCUMENTATION_GUIDANCE =
  'For UI guidance, say what you could not verify. Never guess steps or make changes for a how-to question. ' +
  'For an authorized action, continue if the available tools establish how to do it. Respect required approvals.';

const SEARCH_FAILED_MESSAGE = `Could not search Twenty's documentation. ${MISSING_DOCUMENTATION_GUIDANCE}`;

@Injectable()
export class SearchHelpCenterTool implements Tool {
  description =
    "Search Twenty's documentation before explaining the UI, where to find a feature or whether it exists. Cite only steps and controls the results show. For requested actions, use the appropriate tool directly when its schema is sufficient.";
  inputSchema = SearchHelpCenterInputZodSchema;
  isReadOnly = true;
  isOpenWorld = true;

  constructor(
    private readonly secureHttpClientService: SecureHttpClientService,
  ) {}

  async execute(
    parameters: ToolInput,
    _context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    const { query } = parameters as SearchHelpCenterInput;

    try {
      const httpClient = this.secureHttpClientService.getHttpClient({
        timeout: HELP_CENTER_REQUEST_TIMEOUT_MS,
        retries: HELP_CENTER_REQUEST_RETRIES,
        shouldResetTimeout: true,
      });

      const response = await httpClient.post(
        HELP_CENTER_MCP_URL,
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: HELP_CENTER_MCP_SEARCH_TOOL_NAME,
            arguments: { query },
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json, text/event-stream',
          },
          responseType: 'text',
        },
      );

      const extraction = extractHelpCenterResults(response.data);

      if (!extraction.isReadable) {
        return {
          success: false,
          message: SEARCH_FAILED_MESSAGE,
          error: extraction.error,
        };
      }

      const { results } = extraction;

      if (results.length === 0) {
        return {
          success: true,
          message: `No documentation found. ${MISSING_DOCUMENTATION_GUIDANCE}`,
          result: [],
        };
      }

      return {
        success: true,
        message: `Found ${results.length} documentation passage${results.length === 1 ? '' : 's'}. Use only menu labels, buttons and steps supported by these passages and say which details you could not verify.`,
        result: results.map((text, index) => `[${index + 1}] ${text}`),
      };
    } catch (error) {
      const errorDetail = isAxiosError(error)
        ? buildHelpCenterErrorDetail(error)
        : error instanceof Error
          ? error.message
          : 'Help center search failed';

      return {
        success: false,
        message: SEARCH_FAILED_MESSAGE,
        error: errorDetail,
      };
    }
  }
}
