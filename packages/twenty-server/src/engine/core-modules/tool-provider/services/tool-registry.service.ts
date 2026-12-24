import { Inject, Injectable, Logger } from '@nestjs/common';

import * as Sentry from '@sentry/node';
import { type ToolSet, jsonSchema } from 'ai';
import { type DatabaseCrudOperation, ToolCategory } from 'twenty-shared/ai';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import { type ToolProvider } from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { TOOL_PROVIDERS } from 'src/engine/core-modules/tool-provider/constants/tool-providers.token';
import { stripEmptyValues } from 'src/engine/core-modules/tool-provider/output-transforms/strip-empty-values.util';
import { normalizeToolOutputToJsonValues } from 'src/engine/core-modules/tool-provider/output-transforms/normalize-tool-output-to-json-values.util';
import { DefinedToolRegistryService } from 'src/engine/core-modules/tool-provider/services/defined-tool-registry.service';
import { ToolExecutorService } from 'src/engine/core-modules/tool-provider/services/tool-executor.service';
import { type LearnToolsAspect } from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import { type PermissionDeniedTool } from 'src/engine/core-modules/tool-provider/types/permission-denied-tool.type';
import { type ToolCatalogOptions } from 'src/engine/core-modules/tool-provider/types/tool-catalog-options.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type ToolOutputTransformOptions } from 'src/engine/core-modules/tool-provider/types/tool-output-transform-options.type';
import { buildUnknownToolArgumentsOutput } from 'src/engine/core-modules/tool-provider/utils/build-unknown-tool-arguments-output.util';
import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';
import { buildToolNotCallableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-callable-output.util';
import { buildToolExecutionFailure } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { findDatabaseCrudToolIndexEntry } from 'src/engine/core-modules/tool-provider/utils/find-database-crud-tool-index-entry.util';
import { findSimilarToolNames } from 'src/engine/core-modules/tool-provider/utils/find-similar-tool-names.util';
import { ToolOutputSpillService } from 'src/engine/core-modules/tool/services/tool-output-spill.service';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { resolveToolCallAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-call-alias.util';
import { RETIRED_TOOL_REPLACEMENTS } from 'src/engine/core-modules/tool-provider/constants/retired-tool-replacements.constant';
import { resolveToolNameAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name-alias.util';

@Injectable()
export class ToolRegistryService {
  private readonly logger = new Logger(ToolRegistryService.name);

  constructor(
    @Inject(TOOL_PROVIDERS)
    private readonly providers: ToolProvider[],
    private readonly definedToolRegistryService: DefinedToolRegistryService,
    private readonly toolExecutorService: ToolExecutorService,
    private readonly toolOutputSpillService: ToolOutputSpillService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  getCatalog(
    context: ToolContext,
    options: ToolCatalogOptions & { includeSchemas: true },
  ): Promise<ToolDescriptor[]>;
  getCatalog(
    context: ToolContext,
    options?: ToolCatalogOptions & { includeSchemas?: false },
  ): Promise<ToolIndexEntry[]>;
  async getCatalog(
    context: ToolContext,
    {
      categories,
      includeSchemas = false,
    }: ToolCatalogOptions & { includeSchemas?: boolean } = {},
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const executionContext = await this.resolveExecutionContext(context);

    const [providerDescriptors, definedToolDescriptors] = await Promise.all([
      this.listProviderDescriptors({
        context: executionContext,
        categories,
        includeSchemas,
      }),
      this.definedToolRegistryService.getAvailableDescriptors(
        executionContext,
        { categories, includeSchemas },
      ),
    ]);

    return [...providerDescriptors, ...definedToolDescriptors].filter(
      (entry) => !context.excludedToolNames?.has(entry.name),
    );
  }

  async resolveSchemas({
    toolNames,
    context,
    precomputedCatalog,
  }: {
    toolNames: string[];
    context: ToolContext;
    precomputedCatalog?: ToolIndexEntry[];
  }): Promise<Map<string, object>> {
    const executionContext = await this.resolveExecutionContext(context);
    const index =
      precomputedCatalog ?? (await this.getCatalog(executionContext));
    const nameSet = new Set(toolNames);
    const matchingEntries = index.filter((entry) => nameSet.has(entry.name));

    const schemas = new Map<string, object>();
    const byCategory = new Map<string, ToolIndexEntry[]>();

    for (const entry of matchingEntries) {
      const definedTool = this.definedToolRegistryService.findDefinedTool(
        entry.name,
      );

      if (isDefined(definedTool)) {
        schemas.set(entry.name, definedTool.inputJsonSchema);

        continue;
      }

      const existing = byCategory.get(entry.category) ?? [];

      existing.push(entry);
      byCategory.set(entry.category, existing);
    }

    for (const [category, entries] of byCategory) {
      const provider = this.providers.find(
        (providerItem) => providerItem.category === category,
      );

      if (!provider) {
        continue;
      }

      const entryNameSet = new Set(entries.map((entry) => entry.name));

      const descriptors = await this.generateProviderDescriptors({
        provider,
        context: executionContext,
        options: { includeSchemas: true, toolNames: entryNameSet },
      });

      for (const descriptor of descriptors) {
        if (
          entryNameSet.has(descriptor.name) &&
          'inputSchema' in descriptor &&
          descriptor.inputSchema
        ) {
          schemas.set(descriptor.name, descriptor.inputSchema);
        }
      }
    }

    return schemas;
  }

  hydrateToolSet(
    descriptors: ToolDescriptor[],
    context: ToolContext,
    options?: ToolOutputTransformOptions,
  ): ToolSet {
    const toolSet: ToolSet = {};

    for (const descriptor of descriptors) {
      const schema = descriptor.inputSchema as Record<string, unknown>;

      const executeFn = async (
        args: Record<string, unknown>,
      ): Promise<ToolOutput> => {
        const unknownArgumentsOutput = buildUnknownToolArgumentsOutput({
          toolName: descriptor.name,
          inputSchema: schema,
          args,
        });

        if (isDefined(unknownArgumentsOutput)) {
          return unknownArgumentsOutput;
        }

        const result = await this.toolExecutorService.dispatch(
          descriptor,
          args,
          context,
        );

        return this.transformToolOutput({
          output: result,
          toolName: descriptor.name,
          workspaceId: context.workspaceId,
          options,
        });
      };

      toolSet[descriptor.name] = {
        description: descriptor.description,
        inputSchema: jsonSchema(schema),
        execute: executeFn,
      };
    }

    return toolSet;
  }

  async getToolsByName(
    names: string[],
    context: ToolContext,
    options?: ToolOutputTransformOptions & ToolCatalogOptions,
  ): Promise<ToolSet> {
    return this.hydrateToolSet(
      await this.getDescriptorsByName({
        names,
        context,
        categories: options?.categories,
      }),
      context,
      options,
    );
  }

  async getDescriptorsByName({
    names,
    context,
    categories,
  }: {
    names: string[];
    context: ToolContext;
  } & ToolCatalogOptions): Promise<ToolDescriptor[]> {
    return this.findDescriptorsInCatalog({
      catalog: await this.getCatalog(context, { categories }),
      names,
      context,
    });
  }

  async findDescriptorsInCatalog({
    catalog,
    names,
    context,
  }: {
    catalog: ToolIndexEntry[];
    names: string[];
    context: ToolContext;
  }): Promise<ToolDescriptor[]> {
    const resolvedNames = names.map(resolveToolNameAlias);
    const nameSet = new Set(resolvedNames);
    const matchingEntries = catalog.filter((entry) => nameSet.has(entry.name));

    const schemas = await this.resolveSchemas({
      toolNames: resolvedNames,
      context: context,
      precomputedCatalog: catalog,
    });

    return matchingEntries
      .filter((entry) => schemas.has(entry.name))
      .map((entry) => ({
        ...entry,
        inputSchema: schemas.get(entry.name)!,
      }));
  }

  async getToolInfo(
    names: string[],
    context: ToolContext,
    aspects: LearnToolsAspect[] = ['description', 'schema'],
  ): Promise<
    Array<{
      name: string;
      description?: string;
      inputSchema?: object;
    }>
  > {
    const catalog = await this.getCatalog(context);
    const resolvedNames = names.map(resolveToolNameAlias);
    const nameSet = new Set(resolvedNames);
    const matchingEntries = catalog.filter((entry) => nameSet.has(entry.name));

    let schemas: Map<string, object> | undefined;

    if (aspects.includes('schema')) {
      schemas = await this.resolveSchemas({
        toolNames: resolvedNames,
        context: context,
        precomputedCatalog: catalog,
      });
    }

    return matchingEntries.map((entry) => {
      const info: {
        name: string;
        description?: string;
        inputSchema?: object;
      } = { name: entry.name };

      if (aspects.includes('description')) {
        info.description = entry.description;
      }

      if (aspects.includes('schema') && schemas) {
        info.inputSchema = schemas.get(entry.name);
      }

      return info;
    });
  }

  async findPermissionDeniedTools({
    context,
    toolNames,
  }: {
    context: ToolContext;
    toolNames: string[];
  }): Promise<PermissionDeniedTool[]> {
    const permissionDeniedTools =
      await this.definedToolRegistryService.findPermissionDeniedTools({
        context: await this.resolveExecutionContext(context),
        toolNames,
      });

    return permissionDeniedTools.filter(
      ({ name }) => !context.excludedToolNames?.has(name),
    );
  }

  async findCatalogEntry(
    toolName: string,
    context: ToolContext,
  ): Promise<ToolIndexEntry | undefined> {
    const catalog = await this.getCatalog(context);
    const resolvedToolName = resolveToolNameAlias(toolName);

    return catalog.find((entry) => entry.name === resolvedToolName);
  }

  async suggestSimilarToolNames(
    toolNames: string[],
    context: ToolContext,
    isToolAllowed: (toolName: string) => boolean = () => true,
  ): Promise<Record<string, string[]>> {
    const catalog = await this.getCatalog(context);
    const candidateToolNames = catalog
      .map((entry) => entry.name)
      .filter(isToolAllowed);

    const suggestionsByToolName: Record<string, string[]> = {};

    for (const toolName of toolNames) {
      const similarToolNames = findSimilarToolNames(
        toolName,
        candidateToolNames,
      );

      if (similarToolNames.length > 0) {
        suggestionsByToolName[toolName] = similarToolNames;
      }
    }

    return suggestionsByToolName;
  }

  async resolveAndExecute(
    requestedToolName: string,
    requestedArgs: Record<string, unknown> | undefined,
    context: ToolContext,
    options?: ToolOutputTransformOptions,
  ): Promise<ToolOutput> {
    const { toolName, toolArguments } = resolveToolCallAlias({
      toolName: requestedToolName,
      toolArguments: requestedArgs ?? {},
    });

    return this.executeOrBuildFailure({
      toolName,
      context,
      execute: async () => {
        if (context.excludedToolNames?.has(toolName)) {
          return buildToolNotCallableOutput(toolName);
        }

        const index = await this.getCatalog(context);
        const entry = index.find((indexEntry) => indexEntry.name === toolName);

        if (!isDefined(entry)) {
          const [permissionDeniedTool] = await this.findPermissionDeniedTools({
            context,
            toolNames: [toolName],
          });

          if (isDefined(permissionDeniedTool)) {
            return buildToolNotAvailableOutput({
              toolName,
              missingPermissionFlags:
                permissionDeniedTool.missingPermissionFlags,
            });
          }

          const retiredToolReplacement =
            RETIRED_TOOL_REPLACEMENTS.get(toolName);

          if (isDefined(retiredToolReplacement)) {
            return {
              success: false,
              message: `Tool "${toolName}" was removed`,
              error: `Tool "${toolName}" was removed. ${retiredToolReplacement}`,
            };
          }

          const similarToolNames = findSimilarToolNames(
            toolName,
            index.map((indexEntry) => indexEntry.name),
          );
          const suggestionHint =
            similarToolNames.length > 0
              ? ` Did you mean: ${similarToolNames.join(', ')}?`
              : '';

          return {
            success: false,
            message: `Tool "${toolName}" not found`,
            error: `Tool "${toolName}" not found.${suggestionHint} Pass your best candidate name to learn_tools to confirm it before executing.`,
          };
        }

        const inputSchemas = await this.resolveSchemas({
          toolNames: [toolName],
          context,
          precomputedCatalog: index,
        });
        const unknownArgumentsOutput = buildUnknownToolArgumentsOutput({
          toolName,
          inputSchema: inputSchemas.get(toolName),
          args: toolArguments,
        });

        if (isDefined(unknownArgumentsOutput)) {
          return unknownArgumentsOutput;
        }

        return this.executeCatalogEntry({
          entry,
          args: toolArguments,
          context,
          options,
        });
      },
    });
  }

  async resolveAndExecuteDatabaseCrud({
    objectName,
    operation,
    args,
    context,
    outputOptions,
  }: {
    objectName: string;
    operation: DatabaseCrudOperation;
    args: Record<string, unknown>;
    context: ToolContext;
    outputOptions?: ToolOutputTransformOptions;
  }): Promise<ToolOutput> {
    return this.executeOrBuildFailure({
      toolName: operation,
      context,
      execute: async () => {
        const lookup = findDatabaseCrudToolIndexEntry({
          toolIndex: await this.getCatalog(context, {
            categories: [ToolCategory.DATABASE_CRUD],
          }),
          objectName,
          operation,
        });

        switch (lookup.status) {
          case 'found':
            return this.executeCatalogEntry({
              entry: lookup.entry,
              args,
              context,
              options: outputOptions,
            });
          case 'operationNotAvailable':
            return {
              success: false,
              message: `Operation "${operation}" is not available on "${lookup.objectNameSingular}"`,
              error: `Operation "${operation}" is not available on "${lookup.objectNameSingular}": the object does not support it or your role does not allow it. Do not retry it.`,
            };
          case 'objectNotFound':
            return {
              success: false,
              message: `Object "${objectName}" not found`,
              error: `Object "${objectName}" not found.${
                lookup.similarObjectNames.length > 0
                  ? ` Did you mean: ${lookup.similarObjectNames.join(', ')}?`
                  : ''
              } Call get_workspace_schema for the objects of this workspace.`,
            };
          default:
            return assertUnreachable(lookup);
        }
      },
    });
  }

  private async executeCatalogEntry({
    entry,
    args,
    context,
    options,
  }: {
    entry: ToolIndexEntry;
    args: Record<string, unknown> | undefined;
    context: ToolContext;
    options?: ToolOutputTransformOptions;
  }): Promise<ToolOutput> {
    const result = await this.toolExecutorService.dispatch(
      entry,
      args,
      context,
    );

    return this.transformToolOutput({
      output: result,
      toolName: entry.name,
      workspaceId: context.workspaceId,
      options,
    });
  }

  private async transformToolOutput({
    output,
    toolName,
    workspaceId,
    options,
  }: {
    output: ToolOutput;
    toolName: string;
    workspaceId: string;
    options?: ToolOutputTransformOptions;
  }): Promise<ToolOutput> {
    const compacted = options?.compactOutput
      ? (stripEmptyValues(output) as ToolOutput)
      : output;

    const inlined = options?.spillLargeOutput
      ? await this.toolOutputSpillService.spillIfTooLarge(
          compacted,
          { workspaceId },
          { toolName },
        )
      : compacted;

    return normalizeToolOutputToJsonValues(inlined);
  }

  private async executeOrBuildFailure({
    toolName,
    context,
    execute,
  }: {
    toolName: string;
    context: ToolContext;
    execute: () => Promise<ToolOutput>;
  }): Promise<ToolOutput> {
    try {
      return await execute();
    } catch (error) {
      const { output, shouldCapture } = buildToolExecutionFailure({
        error,
        toolName,
      });

      if (shouldCapture) {
        this.exceptionHandlerService.captureExceptions([error], {
          workspace: { id: context.workspaceId },
        });
      }

      this.logger.error(
        `Error executing tool "${toolName}" in workspace ${context.workspaceId}: ${output.error}`,
      );

      return output;
    }
  }

  async getToolsByCategories(
    context: ToolContext,
    {
      categories,
      isToolOffered,
    }: {
      categories: ToolCategory[];
      isToolOffered: (tool: ToolIndexEntry) => boolean;
    },
  ): Promise<ToolSet> {
    const descriptors = (
      await this.getCatalog(context, { categories, includeSchemas: true })
    ).filter(isToolOffered);

    const toolSet = this.hydrateToolSet(descriptors, context);

    this.logger.log(
      `Generated ${Object.keys(toolSet).length} tools for categories: [${categories.join(', ')}]`,
    );

    return toolSet;
  }

  private async listProviderDescriptors({
    context,
    categories,
    includeSchemas,
  }: {
    context: ToolContext;
    categories: ToolCategory[] | undefined;
    includeSchemas: boolean;
  }): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const descriptorsByProvider = await Promise.all(
      this.providers
        .filter(
          (provider) =>
            !isDefined(categories) || categories.includes(provider.category),
        )
        .map(async (provider) =>
          (await provider.isAvailable(context))
            ? this.generateProviderDescriptors({
                provider,
                context,
                options: { includeSchemas },
              })
            : [],
        ),
    );

    return descriptorsByProvider.flat();
  }

  private generateProviderDescriptors({
    provider,
    context,
    options,
  }: {
    provider: ToolProvider;
    context: ToolContext;
    options: GenerateDescriptorOptions;
  }): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    return Sentry.startSpan(
      {
        name: `tool provider ${provider.category} descriptors`,
        op: 'tool.descriptors',
        onlyIfParent: true,
        attributes: {
          'tool.category': provider.category,
          'tool.include_schemas': options.includeSchemas ?? false,
          ...(isDefined(options.toolNames) && {
            'tool.requested_count': options.toolNames.size,
          }),
        },
      },
      async (span) => {
        const providerDescriptors = await provider.generateDescriptors(
          context,
          options,
        );

        const descriptors = providerDescriptors.filter(
          (descriptor) =>
            !isDefined(
              this.definedToolRegistryService.findDefinedTool(descriptor.name),
            ),
        );

        span.setAttribute('tool.descriptor_count', descriptors.length);

        return descriptors;
      },
    );
  }

  // Resolvers rebuild the caller's authorization and know nothing of an agent's explicit grants
  private async resolveExecutionContext(
    context: ToolContext,
  ): Promise<ToolContext> {
    if (!isDefined(context.resolveExecutionContext)) {
      return context;
    }

    return {
      ...(await context.resolveExecutionContext()),
      explicitObjectGrants: context.explicitObjectGrants,
    };
  }
}
