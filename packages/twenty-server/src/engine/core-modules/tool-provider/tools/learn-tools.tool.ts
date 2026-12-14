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
      'Tool names to learn. A name you built from the CRUD grammar is fine: unknown names come back under notFound with the closest matching names. Pass every tool you need to learn in this single array — do not make separate learn_tools calls per tool.',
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
    'Get input schemas for tools, and confirm a tool name exists. Pass all the tool names you need in a single call (toolNames accepts an array) rather than calling learn_tools once per tool. A name you built from the CRUD grammar is safe to pass: unknown names come back under notFound with the closest matching names, so you never need a catalog call just to check a name. A tool that exists but that the current role is not permitted to use comes back under permissionDenied with the permission it needs. When the schemas asked for are too large to return together, the ones left out are listed under deferredToolNames: call learn_tools again for those.',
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
      const learnedNames = returnedToolInfos.map((toolInfo) => toolInfo.name);
      const toolNoun = learnedNames.length === 1 ? 'tool' : 'tools';

      messageParts.push(
        `Learned ${learnedNames.length} ${toolNoun}: ${learnedNames.join(', ')}`,
      );
    }

    if (notFound.length > 0) {
      const notFoundDescription = notFound
        .map((name) => {
          const similarToolNames = suggestions[name];

          return similarToolNames?.length
            ? `${name} (did you mean: ${similarToolNames.join(', ')}?)`
            : name;
        })
        .join('; ');

      messageParts.push(`Could not find: ${notFoundDescription}`);
    }

    if (permissionDenied.length > 0) {
      const permissionDeniedDescription = permissionDenied
        .map(
          ({ name, missingPermission }) => `${name} needs ${missingPermission}`,
        )
        .join('; ');

      messageParts.push(
        `Not permitted for the current role: ${permissionDeniedDescription}. Do not look for another tool that does the same thing: tell the user which permission is missing and what you can still do. ${PERMISSION_GRANT_GUIDANCE}`,
      );
    }

    if (deferredToolNames.length > 0) {
      messageParts.push(
        `Too large to return together, call learn_tools again for: ${deferredToolNames.join(', ')}`,
      );
    }

    return {
      tools: returnedToolInfos,
      notFound,
      ...(permissionDenied.length > 0 && { permissionDenied }),
      ...(deferredToolNames.length > 0 && { deferredToolNames }),
      ...(Object.keys(suggestions).length > 0 && { suggestions }),
      message:
        messageParts.length > 0
          ? `${messageParts.join('. ')}.`
          : 'No matching tools found.',
    };
  },
});
