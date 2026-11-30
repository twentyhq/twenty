import { type JSONValue } from 'ai';

import { type ToolRecordReference } from './ToolWidget';

export type AgentTriggerRecordChange = ToolRecordReference & {
  before?: Record<string, JSONValue>;
  after?: Record<string, JSONValue>;
  diff?: Record<string, JSONValue>;
};

export type AgentTriggerPromptDetails = {
  agentId: string;
  instructions: string | null;
} & (
  | {
      type: 'DATABASE_EVENT';
      eventName: string;
      objectNameSingular: string;
      records: AgentTriggerRecordChange[];
    }
  | {
      type: 'CRON';
    }
);
