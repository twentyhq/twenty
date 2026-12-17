import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  buildToolInputJsonSchema,
  DEFAULT_TOOL_INPUT_SCHEMA,
} from 'twenty-shared/logic-function';

import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { isRoleLimitedOAuthClient } from 'src/engine/core-modules/application/utils/is-role-limited-oauth-client.util';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

import { ToolCategory } from 'twenty-shared/ai';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { buildLogicFunctionToolName } from 'src/engine/core-modules/tool-provider/utils/build-logic-function-tool-name.util';

@Injectable()
export class LogicFunctionToolProvider implements ToolProvider {
  readonly category = ToolCategory.LOGIC_FUNCTION;

  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly logicFunctionPermissionService: LogicFunctionPermissionService,
  ) {}

  // A logic function runs with its application's role and the user's access, which a client's own narrower role does not bound
  async isAvailable(context: ToolContext): Promise<boolean> {
    return !isRoleLimitedOAuthClient(context.application);
  }

  async execute({
    descriptor: { name, executionRef },
    args,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    if (executionRef.kind !== 'logic_function') {
      throw new Error(`Expected a logic function ref (tool: ${name})`);
    }

    const result = await this.logicFunctionExecutorService.execute({
      logicFunctionId: executionRef.logicFunctionId,
      workspaceId: context.workspaceId,
      payload: args,
      invocation: { type: 'caller', authContext: context.authContext },
    });

    if (result.error) {
      return {
        success: false,
        message: 'Logic function execution failed',
        error: result.error.errorMessage,
      };
    }

    return {
      success: true,
      message: 'Logic function executed successfully',
      result: result.data ?? undefined,
    };
  }

  async generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const includeSchemas = options?.includeSchemas ?? true;

    const {
      flatLogicFunctionMaps,
      flatObjectMetadataMaps,
      flatFrontComponentMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: context.workspaceId,
          flatMapsKeys: [
            'flatLogicFunctionMaps',
            'flatObjectMetadataMaps',
            'flatFrontComponentMaps',
          ],
        },
      );

    const resolveWidgetFrontComponentId = (
      frontComponentUniversalIdentifier: string | undefined,
    ) =>
      isDefined(frontComponentUniversalIdentifier)
        ? flatFrontComponentMaps.byUniversalIdentifier[
            frontComponentUniversalIdentifier
          ]?.id
        : undefined;

    const resolveObjectLabel = (objectUniversalIdentifier: string) =>
      flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier]
        ?.labelSingular;

    const reachableLogicFunctionsWithSchema = Object.values(
      flatLogicFunctionMaps.byUniversalIdentifier,
    ).filter(
      (fn): fn is FlatLogicFunction =>
        isDefined(fn) &&
        isDefined(fn.toolTriggerSettings) &&
        fn.deletedAt === null &&
        (context.isLimitedToPermissionGatedLogicFunctions !== true ||
          isNonEmptyArray(fn.requiredPermissionFlagUniversalIdentifiers)) &&
        canCallerReachApplication({
          callingApplication: context.application,
          applicationId: fn.applicationId,
          operation: 'trigger',
          workspaceCustomApplicationId:
            context.authContext?.workspace.workspaceCustomApplicationId,
        }),
    );

    const logicFunctionsWithSchema = await this.filterGrantedLogicFunctions({
      context,
      logicFunctions: reachableLogicFunctionsWithSchema,
    });

    const descriptors: (ToolIndexEntry | ToolDescriptor)[] = [];

    for (const logicFunction of logicFunctionsWithSchema) {
      const toolName = buildLogicFunctionToolName(logicFunction.name);

      const base: ToolIndexEntry = {
        name: toolName,
        label: logicFunction.name,
        description:
          logicFunction.description ||
          `Execute the ${logicFunction.name} logic function`,
        category: ToolCategory.LOGIC_FUNCTION,
        isOpenWorld: true,
        executionRef: {
          kind: 'logic_function',
          logicFunctionId: logicFunction.id,
        },
        frontComponentId: resolveWidgetFrontComponentId(
          logicFunction.toolTriggerSettings?.frontComponentUniversalIdentifier,
        ),
      };

      if (includeSchemas) {
        descriptors.push({
          ...base,
          inputSchema: isDefined(logicFunction.toolTriggerSettings?.inputSchema)
            ? (buildToolInputJsonSchema(
                logicFunction.toolTriggerSettings.inputSchema,
                resolveObjectLabel,
              ) as object)
            : DEFAULT_TOOL_INPUT_SCHEMA,
        });
      } else {
        descriptors.push(base);
      }
    }

    return descriptors;
  }

  private async filterGrantedLogicFunctions({
    context,
    logicFunctions,
  }: {
    context: ToolContext;
    logicFunctions: FlatLogicFunction[];
  }): Promise<FlatLogicFunction[]> {
    const grantedLogicFunctions = await Promise.all(
      logicFunctions.map(async (logicFunction) => {
        const notGrantedPermissionFlagLabels =
          await this.logicFunctionPermissionService.findRequiredPermissionFlagLabelsNotGranted(
            {
              workspaceId: context.workspaceId,
              authContext: context.authContext,
              flatLogicFunction: logicFunction,
            },
          );

        return notGrantedPermissionFlagLabels.length === 0
          ? logicFunction
          : undefined;
      }),
    );

    return grantedLogicFunctions.filter(isDefined);
  }
}
