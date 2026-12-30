import { parse } from 'path';

import { isNonEmptyString } from '@sniptt/guards';
import { type LogicFunctionManifest } from 'twenty-shared/application';
import { LOGIC_FUNCTION_MAX_RETRY_LIMIT } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';
import { addInputSchemaPropertyPositions } from 'twenty-shared/workflow';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { CONNECTION_FLOW_LOGIC_FUNCTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/application/connection-provider/constants/connection-flow-logic-function-timeout-seconds.constant';
import { isPackagedApplicationSource } from 'src/engine/core-modules/application/application-registration/utils/is-packaged-application-source.util';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { LEGACY_LOGIC_FUNCTION_TRIGGER_SETTINGS } from 'src/engine/metadata-modules/logic-function/constants/legacy-logic-function-trigger-settings.constant';
import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';

const resolveExecutionMode = ({
  logicFunctionManifest,
  applicationSourceType,
}: {
  logicFunctionManifest: LogicFunctionManifest;
  applicationSourceType: ApplicationRegistrationSourceType;
}): LogicFunctionExecutionMode => {
  const canRunPrebuilt =
    applicationSourceType === ApplicationRegistrationSourceType.LOCAL ||
    isPackagedApplicationSource(applicationSourceType);

  return canRunPrebuilt &&
    isNonEmptyString(logicFunctionManifest.builtHandlerChecksum)
    ? LogicFunctionExecutionMode.PREBUILT
    : LogicFunctionExecutionMode.LIVE;
};

const toStoredWorkflowActionTriggerSettings = (
  workflowActionTriggerSettings: LogicFunctionManifest['workflowActionTriggerSettings'],
): UniversalFlatLogicFunction['workflowActionTriggerSettings'] => {
  if (!isDefined(workflowActionTriggerSettings)) {
    return null;
  }

  const { inputSchema } = workflowActionTriggerSettings;

  return isDefined(inputSchema)
    ? {
        ...workflowActionTriggerSettings,
        inputSchema: addInputSchemaPropertyPositions(inputSchema),
      }
    : workflowActionTriggerSettings;
};

export const fromLogicFunctionManifestToUniversalFlatLogicFunction = ({
  logicFunctionManifest,
  applicationUniversalIdentifier,
  applicationSourceType,
  connectionFlowLogicFunctionUniversalIdentifiers,
  now,
}: {
  logicFunctionManifest: LogicFunctionManifest;
  applicationUniversalIdentifier: string;
  applicationSourceType: ApplicationRegistrationSourceType;
  connectionFlowLogicFunctionUniversalIdentifiers: Set<string>;
  now: string;
}): UniversalFlatLogicFunction => {
  const name =
    logicFunctionManifest.name ?? parse(logicFunctionManifest.handlerName).name;

  const timeoutSeconds = logicFunctionManifest.timeoutSeconds ?? 300;

  return {
    universalIdentifier: logicFunctionManifest.universalIdentifier,
    applicationUniversalIdentifier,
    name,
    description: logicFunctionManifest.description ?? null,
    timeoutSeconds: connectionFlowLogicFunctionUniversalIdentifiers.has(
      logicFunctionManifest.universalIdentifier,
    )
      ? Math.min(timeoutSeconds, CONNECTION_FLOW_LOGIC_FUNCTION_TIMEOUT_SECONDS)
      : timeoutSeconds,
    jobFailureHandlerName: logicFunctionManifest.jobFailureHandlerName ?? null,
    requiredPermissionFlagUniversalIdentifiers: [
      ...new Set(
        logicFunctionManifest.requiredPermissionFlagUniversalIdentifiers ?? [],
      ),
    ],
    retryLimit: isDefined(logicFunctionManifest.retryLimit)
      ? Math.min(
          Math.max(Math.trunc(logicFunctionManifest.retryLimit), 0),
          LOGIC_FUNCTION_MAX_RETRY_LIMIT,
        )
      : null,
    sourceHandlerPath: logicFunctionManifest.sourceHandlerPath,
    builtHandlerPath: logicFunctionManifest.builtHandlerPath,
    handlerName: logicFunctionManifest.handlerName,
    checksum: logicFunctionManifest.builtHandlerChecksum ?? null,
    ...LEGACY_LOGIC_FUNCTION_TRIGGER_SETTINGS,
    serverRouteTriggerSettings:
      logicFunctionManifest.serverRouteTriggerSettings ?? null,
    toolTriggerSettings: logicFunctionManifest.toolTriggerSettings ?? null,
    workflowActionTriggerSettings: toStoredWorkflowActionTriggerSettings(
      logicFunctionManifest.workflowActionTriggerSettings,
    ),
    isBuildUpToDate: true,
    executionMode: resolveExecutionMode({
      logicFunctionManifest,
      applicationSourceType,
    }),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
};
