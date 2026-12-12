import { type AiChatComposerLocalFile } from '@/ai-chat/composer/types/AiChatComposerLocalFile';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';

export type AiChatComposerAttachmentItem = {
  key: string;
  selectionIndex: number;
  fileName: string;
  localFile?: AiChatComposerLocalFile;
  attachment?: AiChatFileUIPart;
  isUploading: boolean;
};
