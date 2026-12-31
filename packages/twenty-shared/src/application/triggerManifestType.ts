import { type EventTriggerManifestSettings } from '@/application/eventTriggerManifestSettingsType';
import { type CronTriggerSettings } from '@/application/logicFunctionManifestType';
import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';
import { type HTTPMethod } from '@/types/HttpMethod';

export type RouteTriggerManifestSettings = {
  path: string;
  httpMethods: HTTPMethod[];
  isAuthRequired: boolean;
  forwardedRequestHeaders?: string[];
};

export type TriggerManifestDefinition =
  | { type: 'CRON'; settings: CronTriggerSettings }
  | { type: 'EVENT'; settings: EventTriggerManifestSettings }
  | { type: 'ROUTE'; settings: RouteTriggerManifestSettings };

export type LogicFunctionTriggerManifest = SyncableEntityOptions &
  TriggerManifestDefinition & {
    // Only read when the trigger is first installed: the workspace can pause it afterwards
    isActive?: boolean;
  };
