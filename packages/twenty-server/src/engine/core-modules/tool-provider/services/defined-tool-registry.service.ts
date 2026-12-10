import { Injectable, type OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';

import { isSnakeCaseToolName, type ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { DEFINE_TOOL_METADATA_KEY } from 'src/engine/core-modules/tool-provider/constants/define-tool-metadata-key.constant';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type DefineToolOptions } from 'src/engine/core-modules/tool-provider/types/define-tool-options.type';
import { type DefinedTool } from 'src/engine/core-modules/tool-provider/types/defined-tool.type';
import { type PermissionDeniedTool } from 'src/engine/core-modules/tool-provider/types/permission-denied-tool.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';
import { buildToolInputJsonSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/build-tool-input-json-schema-or-throw.util';
import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';
import { humanizeToolName } from 'src/engine/core-modules/tool-provider/utils/tool-set-to-descriptors.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AccessPolicyService } from 'src/engine/guards/access-policy/access-policy.service';
import { type ToolAccessPolicyVerdict } from 'src/engine/guards/types/tool-access-policy-verdict.type';

@Injectable()
export class DefinedToolRegistryService implements OnModuleInit {
  private readonly definedToolsByName = new Map<string, DefinedTool>();

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly accessPolicyService: AccessPolicyService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  onModuleInit() {
    for (const { instance, metatype } of this.discoveryService.getProviders()) {
      if (!isDefined(metatype)) {
        continue;
      }

      const options: DefineToolOptions | undefined = Reflect.getMetadata(
        DEFINE_TOOL_METADATA_KEY,
        metatype,
      );

      if (isDefined(options)) {
        this.register(options, instance);
      }
    }
  }

  findDefinedTool(toolName: string): DefinedTool | undefined {
    return this.definedToolsByName.get(toolName);
  }

  async getDescriptorsByAvailability({
    context,
    categories,
    includeSchemas,
  }: {
    context: ToolContext;
    categories?: ToolCategory[];
    includeSchemas: boolean;
  }): Promise<{
    availableDescriptors: (ToolIndexEntry | ToolDescriptor)[];
    permissionDeniedTools: PermissionDeniedTool[];
  }> {
    const requestedTools = [...this.definedToolsByName.values()].filter(
      ({ options }) =>
        !isDefined(categories) || categories.includes(options.category),
    );
    const verdicts = await this.evaluateAccessPolicies({
      definedTools: requestedTools,
      context,
    });

    const availableDescriptors = requestedTools
      .filter((_, index) => verdicts[index].status === 'satisfied')
      .map(
        ({
          options: {
            name,
            description,
            category,
            icon,
            isDestructive,
            isReadOnly,
            isOpenWorld,
          },
          inputJsonSchema,
        }) => {
          const entry: ToolIndexEntry = {
            name,
            label: humanizeToolName(name),
            description,
            category,
            executionRef: { kind: 'static', toolId: name },
            ...(isDefined(icon) && { icon }),
            ...(isDestructive && { isDestructive }),
            ...(isReadOnly && { isReadOnly }),
            ...(isOpenWorld && { isOpenWorld }),
          };

          return includeSchemas
            ? { ...entry, inputSchema: inputJsonSchema }
            : entry;
        },
      );

    return {
      availableDescriptors,
      permissionDeniedTools: this.toPermissionDeniedTools({
        definedTools: requestedTools,
        verdicts,
      }),
    };
  }

  async findPermissionDeniedTools({
    context,
    toolNames,
  }: {
    context: ToolContext;
    toolNames: string[];
  }): Promise<PermissionDeniedTool[]> {
    const requestedTools = toolNames
      .map((toolName) => this.definedToolsByName.get(toolName))
      .filter(isDefined);

    return this.toPermissionDeniedTools({
      definedTools: requestedTools,
      verdicts: await this.evaluateAccessPolicies({
        definedTools: requestedTools,
        context,
      }),
    });
  }

  async execute({
    definedTool,
    args,
    context,
  }: {
    definedTool: DefinedTool;
    args: Record<string, unknown>;
    context: ToolContext;
  }): Promise<ToolOutput> {
    const { options, tool } = definedTool;

    const [verdict] = await this.evaluateAccessPolicies({
      definedTools: [definedTool],
      context,
    });

    if (verdict.status === 'closedToCaller') {
      return buildToolNotAvailableOutput({ toolName: options.name });
    }

    if (verdict.status === 'missingPermissionFlags') {
      return buildToolNotAvailableOutput({
        toolName: options.name,
        missingPermissionFlags: verdict.missingPermissionFlags,
      });
    }

    const parsedInput = await tool.inputSchema.safeParseAsync(args);

    if (!parsedInput.success) {
      return buildInvalidToolArgumentsOutput({
        toolName: options.name,
        error: parsedInput.error,
      });
    }

    return tool.execute({ input: parsedInput.data, context });
  }

  private async evaluateAccessPolicies({
    definedTools,
    context,
  }: {
    definedTools: DefinedTool[];
    context: ToolContext;
  }): Promise<ToolAccessPolicyVerdict[]> {
    const featureFlagsMap =
      await this.featureFlagService.getWorkspaceFeatureFlagsMap(
        context.workspaceId,
      );

    return Promise.all(
      definedTools.map(({ options: { accessPolicy } }) =>
        this.accessPolicyService.evaluateToolAccessPolicy({
          accessPolicy,
          authContext: context.authContext,
          featureFlagsMap,
        }),
      ),
    );
  }

  private toPermissionDeniedTools({
    definedTools,
    verdicts,
  }: {
    definedTools: DefinedTool[];
    verdicts: ToolAccessPolicyVerdict[];
  }): PermissionDeniedTool[] {
    return definedTools.flatMap(({ options: { name } }, index) => {
      const verdict = verdicts[index];

      if (verdict.status !== 'missingPermissionFlags') {
        return [];
      }

      return [
        {
          name,
          missingPermissionFlags: verdict.missingPermissionFlags,
        },
      ];
    });
  }

  private register(options: DefineToolOptions, instance: unknown): void {
    const { name } = options;

    if (!(instance instanceof BaseTool)) {
      throw new Error(
        `@DefineTool "${name}" must decorate a singleton provider that extends BaseTool`,
      );
    }

    if (!isSnakeCaseToolName(name)) {
      throw new Error(
        `@DefineTool "${name}" must be snake_case, for example "delete_webhook"`,
      );
    }

    if (this.definedToolsByName.has(name)) {
      throw new Error(`@DefineTool "${name}" is declared more than once`);
    }

    const inputJsonSchema = buildToolInputJsonSchemaOrThrow({
      toolName: name,
      inputSchema: instance.inputSchema,
    });

    this.definedToolsByName.set(name, {
      options,
      tool: instance,
      inputJsonSchema,
    });
  }
}
