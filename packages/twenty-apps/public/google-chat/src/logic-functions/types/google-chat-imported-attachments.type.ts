import { type GoogleChatRefusedFile } from 'src/logic-functions/types/google-chat-refused-file.type';

export type GoogleChatImportedAttachments = {
  attachments: { fileId: string; filename: string }[];
  refusedFiles: GoogleChatRefusedFile[];
};
