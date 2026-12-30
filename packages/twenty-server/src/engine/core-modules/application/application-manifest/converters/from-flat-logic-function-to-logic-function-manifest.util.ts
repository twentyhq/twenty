import { type LogicFunctionManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { reconstructLogicFunctionSingleTriggerSettings } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-logic-function-single-trigger-settings.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

export const fromFlatLogicFunctionToLogicFunctionManifest = ({
  logicFunction,
  ...flatEntityMaps
}: {
  logicFunction: FlatLogicFunction;
} & Pick<
  AllFlatEntityMaps,
  'flatTriggerMaps' | 'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): LogicFunctionManifest | undefined => {
  if (!isDefined(logicFunction.checksum)) {
    return undefined;
  }
  return {
    universalIdentifier: logicFunction.universalIdentifier,
    name: logicFunction.name,
    ...(isDefined(logicFunction.description)
      ? { description: logicFunction.description }
      : {}),
    timeoutSeconds: logicFunction.timeoutSeconds,
    ...(isDefined(logicFunction.retryLimit)
      ? { retryLimit: logicFunction.retryLimit }
      : {}),
    requiredPermissionFlagUniversalIdentifiers:
      logicFunction.requiredPermissionFlagUniversalIdentifiers,
    ...(isDefined(logicFunction.jobFailureHandlerName)
      ? { jobFailureHandlerName: logicFunction.jobFailureHandlerName }
      : {}),
    sourceHandlerPath: logicFunction.sourceHandlerPath,
    builtHandlerPath: logicFunction.builtHandlerPath,
    builtHandlerChecksum: logicFunction.checksum,
    handlerName: logicFunction.handlerName,
    ...reconstructLogicFunctionSingleTriggerSettings({
      logicFunctionUniversalIdentifier: logicFunction.universalIdentifier,
      ...flatEntityMaps,
    }),
    ...(isDefined(logicFunction.serverRouteTriggerSettings)
      ? { serverRouteTriggerSettings: logicFunction.serverRouteTriggerSettings }
      : {}),
    ...(isDefined(logicFunction.toolTriggerSettings)
      ? { toolTriggerSettings: logicFunction.toolTriggerSettings }
      : {}),
    ...(isDefined(logicFunction.workflowActionTriggerSettings)
      ? {
          workflowActionTriggerSettings:
            logicFunction.workflowActionTriggerSettings,
        }
      : {}),
  };
};
