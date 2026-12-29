import { type ActorMetadata } from 'twenty-shared/types';

const BUILT_IN_ASSISTANT_CONTEXT = { isBuiltInAssistant: true };

// read back by isBuiltInAssistantMessage, as the assistant's turns name no agent
export const markTurnCreatorAsBuiltInAssistant = (
  creator: ActorMetadata,
): ActorMetadata => ({
  ...creator,
  context: { ...creator.context, ...BUILT_IN_ASSISTANT_CONTEXT },
});
