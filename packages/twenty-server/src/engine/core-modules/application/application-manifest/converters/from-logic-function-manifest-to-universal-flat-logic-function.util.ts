import { parse } from 'path';

import { isNonEmptyString } from '@sniptt/guards';
import {
  isAppEventTriggerManifestSettings,
  type LogicFunctionManifest,
} from 'twenty-shared/application';
import { LOGIC_FUNCTION_MAX_RETRY_LIMIT } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';
import { addInputSchemaPropertyPositions } from 'twenty-shared/workflow';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { CONNECTION_FLOW_LOGIC_FUNCTION_TIMEOUT_SECONDS } from 'src/engine/core-modules/application/connection-provider/constants/connection-flow-logic-function-timeout-seconds.constant';
import { isPackagedApplicationSource } from 'src/engine/core-modules/application/application-registration/utils/is-packaged-application-source.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { toStoredDatabaseEventTriggerSettingsOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/to-stored-database-event-trigger-settings-or-throw.util';
import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';

const resolveExecutionMode = ({
  logicFunctionManifest,
  applicationSourceType,
  logicFunctionExecutionMode,
  existingFlatLogicFunctionMaps,
}: {
  logicFunctionManifest: LogicFunctionManifest;
  applicationSourceType: ApplicationRegistrationSourceType;
  logicFunctionExecutionMode?: LogicFunctionExecutionMode;
  existingFlatLogicFunctionMaps: AllFlatEntityMaps['flatLogicFunctionMaps'];
}): LogicFunctionExecutionMode => {
  if (isDefined(logicFunctionExecutionMode)) {
    return isNonEmptyString(logicFunctionManifest.builtHandlerChecksum)
      ? logicFunctionExecutionMode
      : LogicFunctionExecutionMode.LIVE;
  }

  const existingFlatLogicFunction = findFlatEntityByUniversalIdentifier({
    flatEntityMaps: existingFlatLogicFunctionMaps,
    universalIdentifier: logicFunctionManifest.universalIdentifier,
  });

  if (isDefined(existingFlatLogicFunction)) {
    return existingFlatLogicFunction.executionMode;
  }

  if (
    isPackagedApplicationSource(applicationSourceType) &&
    isNonEmptyString(logicFunctionManifest.builtHandlerChecksum)
  ) {
    return LogicFunctionExecutionMode.PREBUILT;
  }

  return LogicFunctionExecutionMode.LIVE;
};

const toStoredEventTriggerSettings = (
  eventTriggerSettings:
    | LogicFunctionManifest['eventTriggerSettings']
    | LogicFunctionManifest['databaseEventTriggerSettings'],
): Pick<
  UniversalFlatLogicFunction,
  'databaseEventTriggerSettings' | 'appEventTriggerSettings'
> => {
  if (!isDefined(eventTriggerSettings)) {
    return {
      databaseEventTriggerSettings: null,
      appEventTriggerSettings: null,
    };
  }

  if (isAppEventTriggerManifestSettings(eventTriggerSettings)) {
    return {
      databaseEventTriggerSettings: null,
      appEventTriggerSettings: {
        eventUniversalIdentifier: eventTriggerSettings.eventUniversalIdentifier,
      },
    };
  }

  return {
    databaseEventTriggerSettings:
      toStoredDatabaseEventTriggerSettingsOrThrow(eventTriggerSettings),
    appEventTriggerSettings: null,
  };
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
  logicFunctionExecutionMode,
  existingFlatLogicFunctionMaps,
  connectionFlowLogicFunctionUniversalIdentifiers,
  now,
}: {
  logicFunctionManifest: LogicFunctionManifest;
  applicationUniversalIdentifier: string;
  applicationSourceType: ApplicationRegistrationSourceType;
  logicFunctionExecutionMode?: LogicFunctionExecutionMode;
  existingFlatLogicFunctionMaps: AllFlatEntityMaps['flatLogicFunctionMaps'];
  connectionFlowLogicFunctionUniversalIdentifiers: Set<string>;
  now: string;
}): UniversalFlatLogicFunction => {
  const name =
    logicFunctionManifest.name ?? parse(logicFunctionManifest.handlerName).name;

  const timeoutSeconds = logicFunctionManifest.timeoutSeconds ?? 300;
  // TODO: remove with the legacy databaseEventTriggerSettings / DATABASE_EVENT manifest form
  const eventTriggerSettings =
    logicFunctionManifest.eventTriggerSettings ??
    logicFunctionManifest.databaseEventTriggerSettings;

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
    cronTriggerSettings: logicFunctionManifest.cronTriggerSettings ?? null,
    ...toStoredEventTriggerSettings(eventTriggerSettings),
    httpRouteTriggerSettings:
      logicFunctionManifest.httpRouteTriggerSettings ?? null,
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
      logicFunctionExecutionMode,
      existingFlatLogicFunctionMaps,
    }),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
};
