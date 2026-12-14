import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-thread-child-object-universal-identifiers.constant';

export const AGENT_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS: string[] = [
  STANDARD_OBJECTS.agentChatThread.universalIdentifier,
  STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
  ...AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
];
