import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';

export type SystemPromptSections = {
  sharedSections: SystemPromptSection[];
  conversationSections: SystemPromptSection[];
};
