export type SystemPromptSection = {
  title: string;
  content: string;
};

export type SystemPromptSections = {
  sharedSections: SystemPromptSection[];
  conversationSections: SystemPromptSection[];
};
