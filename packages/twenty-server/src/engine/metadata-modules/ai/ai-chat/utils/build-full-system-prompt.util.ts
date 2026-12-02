import { type BuildSystemPromptArguments } from 'src/engine/metadata-modules/ai/ai-chat/types/build-system-prompt-arguments.type';
import { type SystemPromptSection } from 'src/engine/metadata-modules/ai/ai-chat/types/system-prompt-section.type';
import { buildSystemPromptSections } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-system-prompt-sections.util';

const joinSections = (sections: SystemPromptSection[]): string =>
  sections.map((section) => section.content).join('\n');

export const buildFullSystemPrompt = (
  args: BuildSystemPromptArguments,
): { sharedSystemPrompt: string; conversationSystemPrompt: string } => {
  const { sharedSections, conversationSections } =
    buildSystemPromptSections(args);

  return {
    sharedSystemPrompt: joinSections(sharedSections),
    conversationSystemPrompt: joinSections(conversationSections),
  };
};
