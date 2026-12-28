// RUN: a new conversation each time the trigger fires.
// TRIGGER: every run the trigger starts continues the same conversation.
export const AGENT_TRIGGER_CONVERSATION_SCOPES = ['RUN', 'TRIGGER'] as const;
