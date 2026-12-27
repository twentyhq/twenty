import {
  type AgentTriggerConversation,
  type AgentTrigger,
} from '@/application/agentTriggerType';
import { type AppEventTriggerSettings } from '@/application/appEventTriggerSettingsType';
import { type TRIGGER_DATABASE_EVENT_ACTIONS } from '@/application/constants/TriggerDatabaseEventActions';
import { type TRIGGER_TYPES } from '@/application/constants/TriggerTypes';
import { type CronTriggerSettings } from '@/application/logicFunctionManifestType';
import { type HTTPMethod } from '@/types/HttpMethod';
import { type FormatRecordSerializedRelationProperties } from '@/types/FormatRecordSerializedRelationProperties';
import { type SerializedRelation } from '@/types/SerializedRelation';
import { type StoredExpressionTree } from '@/types/StoredExpressionTree';

export type TriggerType = (typeof TRIGGER_TYPES)[number];

export type TriggerDatabaseEventAction =
  (typeof TRIGGER_DATABASE_EVENT_ACTIONS)[number];

export type TriggerDatabaseEventSettings = {
  // Absent listens to every object; null is an object that no longer exists, which never matches
  objectMetadataId?: SerializedRelation | null;
  // Absent listens to every action
  action?: TriggerDatabaseEventAction;
  watchedFieldMetadataIds?: SerializedRelation[];
  batchMode?: boolean;
  conditionTree?: StoredExpressionTree;
};

export type TriggerAppEventSettings = AppEventTriggerSettings & {
  connectedAccountId?: string;
  conditionTree?: StoredExpressionTree;
};

export type TriggerRouteSettings = {
  // Absent for a route called at the address of its target
  path?: string;
  httpMethods: HTTPMethod[];
  isAuthRequired: boolean;
  forwardedRequestHeaders?: string[];
};

export type TriggerSettingsByType = {
  CRON: CronTriggerSettings;
  DATABASE_EVENT: TriggerDatabaseEventSettings;
  APP_EVENT: TriggerAppEventSettings;
  ROUTE: TriggerRouteSettings;
};

export type TriggerSettings<TTriggerType extends TriggerType = TriggerType> =
  TriggerSettingsByType[TTriggerType];

export type UniversalTriggerSettings<
  TTriggerType extends TriggerType = TriggerType,
> = FormatRecordSerializedRelationProperties<TriggerSettings<TTriggerType>>;

export type AgentTriggerTargetSettings = {
  instructions: AgentTrigger['instructions'];
  conversation?: AgentTriggerConversation;
};

// The version the trigger was read from, so it never starts another one with conditions that were not written for it
export type WorkflowTriggerTargetSettings = {
  workflowVersionUniversalIdentifier: string;
};

// How the target runs once the trigger fired; null for a target that takes no settings
export type TriggerTargetSettingsByTarget = {
  logicFunction: null;
  agent: AgentTriggerTargetSettings;
  workflow: WorkflowTriggerTargetSettings;
};

export type TriggerTargetSettings =
  TriggerTargetSettingsByTarget[keyof TriggerTargetSettingsByTarget];
