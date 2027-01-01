import {
  type CronTriggerSettings,
  type DatabaseEventTriggerSettings,
} from '@/application/logicFunctionManifestType';
import { type AppEventTriggerSettings } from '@/application/appEventTriggerSettingsType';
import { type AGENT_TRIGGER_CONVERSATION_SCOPES } from '@/application/constants/AgentTriggerConversationScopes';
import { type AGENT_TRIGGER_TYPES } from '@/application/constants/AgentTriggerTypes';
import { type EventTriggerManifestSettings } from '@/application/eventTriggerManifestSettingsType';

export type AgentTriggerType = (typeof AGENT_TRIGGER_TYPES)[number];

export type AgentTriggerConversationScope =
  (typeof AGENT_TRIGGER_CONVERSATION_SCOPES)[number];

export type AgentTriggerConversation = {
  scope: AgentTriggerConversationScope;
};

type AgentTriggerBase = {
  // Stays the same across edits so cron deduplication and run threads keep keying on it
  id: string;
  isActive: boolean;
  instructions: string | null;
  // RUN when absent
  conversation?: AgentTriggerConversation;
};

export type AgentDatabaseEventTrigger = AgentTriggerBase & {
  type: 'DATABASE_EVENT';
  settings: DatabaseEventTriggerSettings;
};

export type AgentCronTrigger = AgentTriggerBase & {
  type: 'CRON';
  settings: CronTriggerSettings;
};

export type AgentAppEventTrigger = AgentTriggerBase & {
  type: 'APP_EVENT';
  settings: AppEventTriggerSettings;
};

export type AgentTrigger =
  | AgentDatabaseEventTrigger
  | AgentCronTrigger
  | AgentAppEventTrigger;

type AgentTriggerManifestBase = {
  universalIdentifier: string;
  isActive?: boolean;
  instructions?: string;
  conversation?: AgentTriggerConversation;
};

/** @deprecated Use an `EVENT` trigger with `on: 'recordEvent'` instead. */
export type AgentDatabaseEventTriggerManifest = AgentTriggerManifestBase & {
  type: 'DATABASE_EVENT';
  settings: DatabaseEventTriggerSettings;
};

export type AgentTriggerManifest =
  | (AgentTriggerManifestBase & {
      type: 'EVENT';
      settings: EventTriggerManifestSettings;
    })
  | AgentDatabaseEventTriggerManifest
  | (AgentTriggerManifestBase & {
      type: 'CRON';
      settings: CronTriggerSettings;
    });
