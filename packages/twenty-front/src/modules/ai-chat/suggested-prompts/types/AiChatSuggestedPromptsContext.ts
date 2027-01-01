import { type BrowsingContext } from 'twenty-shared/ai';

export type AiChatSuggestedPromptsContext = {
  browsingContextType: BrowsingContext['type'];
  objectNameSingular: string;
};
