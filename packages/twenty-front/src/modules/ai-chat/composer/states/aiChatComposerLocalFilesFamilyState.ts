import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';

export const aiChatComposerLocalFilesFamilyState = createAtomFamilyState<
  AiChatComposerLocalFile[],
  { threadId: string }
>({
  key: 'aiChatComposerLocalFilesFamilyState',
  defaultValue: [],
});
