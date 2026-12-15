import {
  type CallToolResult,
  CLIENT_CAPABILITIES_META_KEY,
  inputRequired,
  type InputRequiredResult,
  PROTOCOL_VERSION_META_KEY,
  type ServerContext,
} from '@modelcontextprotocol/server';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { MCP_MODERN_PROTOCOL_VERSION } from 'src/engine/api/mcp/constants/mcp-modern-protocol-version.constant';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const urlElicitationEnvelope = z.object({
  [PROTOCOL_VERSION_META_KEY]: z.literal(MCP_MODERN_PROTOCOL_VERSION),
  [CLIENT_CAPABILITIES_META_KEY]: z.object({
    elicitation: z.object({ url: z.object({}) }),
  }),
});

const previewSchema = z.object({
  success: z.literal(true),
  result: z.object({ draftId: z.uuid(), reviewUrl: z.url() }),
});

const reviewResponsesSchema = z.tuple([
  z.tuple([
    z.uuid(),
    z.object({ action: z.enum(['accept', 'decline', 'cancel']) }),
  ]),
]);

const draftStatusSchema = z.object({
  draftId: z.uuid(),
  checksum: z.string(),
  name: z.string(),
  isCurrent: z.boolean(),
  publishedComponentId: z.uuid().optional(),
});

export const callFrontComponentPreview = async ({
  request,
  execute,
  readDraft,
}: {
  request: Pick<ServerContext['mcpReq'], 'envelope' | 'inputResponses'>;
  execute: (includeStructuredContent?: boolean) => Promise<CallToolResult>;
  readDraft: (draftId: string) => Promise<ToolOutput>;
}): Promise<CallToolResult | InputRequiredResult> => {
  // A URL response only acknowledges navigation. Re-read the draft through the caller's registry on retry.
  if (isDefined(request.inputResponses)) {
    const responses = reviewResponsesSchema.safeParse(
      Object.entries(request.inputResponses),
    );
    const [draftId, response] = responses.data?.[0] ?? [];
    const draft = isDefined(draftId) ? await readDraft(draftId) : undefined;
    const status = draftStatusSchema.safeParse(draft?.result);

    if (!draft?.success || !status.success) {
      return {
        isError: true,
        content: [
          { type: 'text', text: 'Could not retrieve this component draft.' },
        ],
      };
    }

    const result = {
      success: true,
      message: isDefined(status.data.publishedComponentId)
        ? 'Component saved in Twenty.'
        : response?.action === 'accept'
          ? 'Review requested. Check get_front_component_draft for publication before offering placement.'
          : 'Review cancelled. Leave the component as a draft.',
      result: status.data,
    };

    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      structuredContent: result,
    };
  }

  if (!urlElicitationEnvelope.safeParse(request.envelope).success) {
    return execute();
  }

  const result = await execute(true);
  const preview = previewSchema.safeParse(result.structuredContent);

  if (result.isError || !preview.success) {
    return result;
  }

  const { draftId, reviewUrl } = preview.data.result;

  return inputRequired({
    inputRequests: {
      [draftId]: inputRequired.elicitUrl({
        message:
          'Open Twenty to review this component and decide whether to save it.',
        url: reviewUrl,
      }),
    },
  });
};
