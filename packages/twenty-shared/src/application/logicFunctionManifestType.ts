import { type SourceFileManifest } from '@/application/sourceFileManifestType';
import { type EventTriggerManifestSettings } from '@/application/eventTriggerManifestSettingsType';
import { type ServerRouteTriggerSettings } from '@/application/serverRouteTriggerSettingsType';
import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';
import { type ToolTriggerSettings } from '@/application/toolTriggerSettingsType';
import { type WorkflowActionTriggerSettings } from '@/application/workflowActionTriggerSettingsType';
import { type HTTPMethod, type StoredExpressionTree } from '@/types';

export type LogicFunctionManifest = SyncableEntityOptions & {
  name?: string;
  description?: string;
  timeoutSeconds?: number;
  retryLimit?: number;
  jobFailureHandlerName?: string;
  // every flag must be granted to the caller's role; system flags or flags of the same application
  requiredPermissionFlagUniversalIdentifiers?: string[];
  /** @deprecated Declare the trigger with `defineTrigger` instead. */
  cronTriggerSettings?: CronTriggerSettings;
  /** @deprecated Declare the trigger with `defineTrigger` instead. */
  eventTriggerSettings?: EventTriggerManifestSettings;
  /** @deprecated Declare the trigger with `defineTrigger` instead. */
  databaseEventTriggerSettings?: DatabaseEventTriggerSettings;
  /** @deprecated Declare the trigger with `defineTrigger` instead. */
  httpRouteTriggerSettings?: HttpRouteTriggerSettings;
  serverRouteTriggerSettings?: ServerRouteTriggerSettings;
  toolTriggerSettings?: ToolTriggerSettings;
  workflowActionTriggerSettings?: WorkflowActionTriggerSettings;
  sourceHandlerPath: string;
  sourceFiles?: SourceFileManifest[];
  builtHandlerPath: string;
  builtHandlerChecksum: string;
  handlerName: string;
};

export type CronTriggerSettings = {
  pattern: string;
  spreadMs?: number;
};

export type DatabaseEventTriggerSettings = {
  eventName: string;
  updatedFields?: string[];
  batchMode?: boolean;
  // Text is what clients write and read; the server evaluates the tree when there is one
  condition?: string;
  conditionTree?: StoredExpressionTree;
};

export type HttpRouteTriggerSettings = {
  path: string;
  httpMethod: HTTPMethod;
  isAuthRequired: boolean;
  forwardedRequestHeaders?: string[];
};
