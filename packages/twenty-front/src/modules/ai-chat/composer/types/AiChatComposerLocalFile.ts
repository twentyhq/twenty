export type AiChatComposerLocalFile = {
  id: string;
  file: File;
  status: 'uploading' | 'failed' | 'uploaded';
  fileId?: string;
};
