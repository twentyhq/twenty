import { type LogicFunctionDTO } from 'src/engine/metadata-modules/logic-function/dtos/logic-function.dto';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const fromFlatLogicFunctionToLogicFunctionDto = (
  flatLogicFunction: FlatLogicFunction,
): LogicFunctionDTO => {
  return {
    id: flatLogicFunction.id,
    universalIdentifier: flatLogicFunction.universalIdentifier,
    name: flatLogicFunction.name,
    description: flatLogicFunction.description ?? undefined,
    runtime: LOGIC_FUNCTION_RUNTIME,
    timeoutSeconds: flatLogicFunction.timeoutSeconds,
    executionMode: flatLogicFunction.executionMode,
    sourceHandlerPath: flatLogicFunction.sourceHandlerPath,
    handlerName: flatLogicFunction.handlerName,
    applicationId: flatLogicFunction.applicationId ?? undefined,
    workspaceId: flatLogicFunction.workspaceId,
    createdAt: new Date(flatLogicFunction.createdAt),
    updatedAt: new Date(flatLogicFunction.updatedAt),
    serverRouteTriggerSettings:
      flatLogicFunction.serverRouteTriggerSettings ?? undefined,
    toolTriggerSettings: flatLogicFunction.toolTriggerSettings ?? undefined,
    workflowActionTriggerSettings:
      flatLogicFunction.workflowActionTriggerSettings ?? undefined,
  };
};
