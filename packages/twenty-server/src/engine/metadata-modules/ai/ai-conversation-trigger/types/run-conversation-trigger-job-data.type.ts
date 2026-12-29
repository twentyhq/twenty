import { type EventOccurrence } from 'twenty-shared/application';

import { type ConversationTriggerRecordEventPayload } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/types/conversation-trigger-payload.type';

export type RunConversationTriggerJobData = {
  workspaceId: string;
  triggerUniversalIdentifier: string;
  occurredAt: string;
  // Names the occurrence when its time does not, so a retry does not post it twice
  occurrenceId?: string;
  recordEventPayload?: ConversationTriggerRecordEventPayload;
  appEventOccurrence?: EventOccurrence;
};
