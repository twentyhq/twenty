import { z } from 'zod';

import { PERMISSION_GRANT_GUIDANCE } from 'src/engine/core-modules/tool-provider/constants/permission-grant-guidance.constant';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { describeMissingPermissionFlags } from 'src/engine/core-modules/tool-provider/utils/describe-missing-permission-flags.util';
import { splitToolInfosWithinBytes } from 'src/engine/core-modules/tool-provider/utils/split-tool-infos-within-bytes.util';
import { resolveToolNameAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name-alias.util';

export const LEARN_TOOLS_TOOL_NAME = 'learn_tools';

const learnToolsAspectSchema = z.enum(['description', 'schema']);

export type LearnToolsAspect = z.infer<typeof learnToolsAspectSchema>;

const learnToolsInputSchema = z.object({
  toolNames: z
    .array(z.string())
    .describe(
      'Pass all needed names together, including names built from the CRUD grammar. Unknown names return suggestions when available.',
    ),
  aspects: z
    .array(learnToolsAspectSchema)
    .optional()
    .default(['description', 'schema'])
    .describe(
      'What to learn: ["description"], ["schema"], or ["description", "schema"].',
    ),
});

type LearnToolsInput = z.infer<typeof learnToolsInputSchema>;

type LearnToolsResultEntry = {
  name: string;
  description?: string;
  inputSchema?: object;
};

type LearnToolsPermissionDeniedEntry = {
  name: string;
  missingPermission: string;
};

type LearnToolsResult = {
  tools: LearnToolsResultEntry[];
  notFound: string[];
  permissionDenied?: LearnToolsPermissionDeniedEntry[];
  suggestions?: Record<string, string[]>;
  message: string;
  deferredToolNames?: string[];
};

type LearnToolsOptions = {
  isToolAllowed?: (toolName: string) => boolean;
  maxInlineOutputBytes?: number;
};

const findPermissionDeniedEntries = async ({
  toolRegistry,
  context,
  toolNames,
}: {
  toolRegistry: Pick<ToolRegistryService, 'findPermissionDeniedTools'>;
  context: ToolContext;
  toolNames: string[];
}): Promise<LearnToolsPermissionDeniedEntry[]> => {
  if (toolNames.length === 0) {
    return [];
  }

  const permissionDeniedTools = await toolRegistry.findPermissionDeniedTools({
    context,
    toolNames,
  });

  return permissionDeniedTools.map(({ name, missingPermissionFlags }) => ({
    name,
    missingPermission: describeMissingPermissionFlags(missingPermissionFlags),
  }));
};

export const createLearnToolsTool = (
  toolRegistry: Pick<
    ToolRegistryService,
    'getToolInfo' | 'suggestSimilarToolNames' | 'findPermissionDeniedTools'
  >,
  context: ToolContext,
  options?: LearnToolsOptions,
) => ({
  description:
    'Confirm tool names and get their input schemas in one call. Check corrected names for notFound entries and request deferredToolNames separately. Never retry or work around permissionDenied.',
  inputSchema: learnToolsInputSchema,
  execute: async (parameters: LearnToolsInput): Promise<LearnToolsResult> => {
    const { aspects } = parameters;
    const toolNames = parameters.toolNames.map(resolveToolNameAlias);

    const { isToolAllowed } = options ?? {};
    const allowedNames = isToolAllowed
      ? toolNames.filter((name) => isToolAllowed(name))
      : toolNames;

    const toolInfos = await toolRegistry.getToolInfo(
      allowedNames,
      context,
      aspects,
    );

    const foundNames = new Set(toolInfos.map((toolInfo) => toolInfo.name));
    const permissionDenied = await findPermissionDeniedEntries({
      toolRegistry,
      context,
      toolNames: allowedNames.filter((name) => !foundNames.has(name)),
    });
    const permissionDeniedNames = new Set(
      permissionDenied.map(({ name }) => name),
    );

    const notFound = toolNames.filter(
      (name) => !foundNames.has(name) && !permissionDeniedNames.has(name),
    );

    const suggestions: Record<string, string[]> =
      notFound.length > 0
        ? await toolRegistry.suggestSimilarToolNames(
            notFound,
            context,
            isToolAllowed,
          )
        : {};

    const messageParts: string[] = [];

    const { returnedToolInfos, deferredToolNames } = splitToolInfosWithinBytes({
      toolInfos,
      maxBytes: options?.maxInlineOutputBytes,
    });

    if (returnedToolInfos.length > 0) {
      const availableNames = returnedToolInfos.map((toolInfo) => toolInfo.name);

      messageParts.push(`Available: ${availableNames.join(', ')}.`);
    }

    if (deferredToolNames.length > 0) {
      messageParts.push(
        `Deferred to fit the response limit. Call learn_tools again for: ${deferredToolNames.join(', ')}.`,
      );
    }

    if (notFound.length > 0) {
      const notFoundDescription = notFound
        .map((name) => {
          const similarToolNames = suggestions[name];

          return similarToolNames?.length
            ? `${name} (similar names: ${similarToolNames.join(', ')})`
            : name;
        })
        .join('; ');

      messageParts.push(
        `No match in this catalog: ${notFoundDescription}. Confirm corrected names with learn_tools.`,
      );
    }

    if (permissionDenied.length > 0) {
      const permissionDeniedDescription = permissionDenied
        .map(
          ({ name, missingPermission }) => `${name} needs ${missingPermission}`,
        )
        .join('; ');

      messageParts.push(
        `Denied for this role: ${permissionDeniedDescription}. Do not retry or bypass this restriction. Tell the user which permission is missing and what you can still do. ${PERMISSION_GRANT_GUIDANCE}.`,
      );
    }

    return {
      message: messageParts.join('\n') || 'No matching tools found.',
      tools: returnedToolInfos,
      notFound,
      ...(permissionDenied.length > 0 && { permissionDenied }),
      ...(deferredToolNames.length > 0 && { deferredToolNames }),
      ...(Object.keys(suggestions).length > 0 && { suggestions }),
    };
  },
});
