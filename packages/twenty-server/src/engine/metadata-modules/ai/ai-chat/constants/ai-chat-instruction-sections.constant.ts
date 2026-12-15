import { CHAT_SYSTEM_PROMPTS } from 'src/engine/metadata-modules/ai/ai-chat/constants/chat-system-prompts.constant';
import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';

export const AI_CHAT_INSTRUCTION_SECTIONS: SystemPromptSection[] = [
  { title: 'Base Instructions', content: CHAT_SYSTEM_PROMPTS.BASE },
  {
    title: 'Browsing Context',
    content: CHAT_SYSTEM_PROMPTS.BROWSING_CONTEXT_INSTRUCTION,
  },
];
