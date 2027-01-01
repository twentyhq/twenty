import { GOOGLE_CHAT_REFUSED_FILE_REASON_TEXTS } from 'src/logic-functions/constants/google-chat-refused-file-reason-texts';
import { type GoogleChatRefusedFile } from 'src/logic-functions/types/google-chat-refused-file.type';

export const buildGoogleChatRefusedFilesText = (
  refusedFiles: GoogleChatRefusedFile[],
): string =>
  [
    refusedFiles.length === 1
      ? 'I could not read a file you sent:'
      : 'I could not read some of the files you sent:',
    ...refusedFiles.map(
      ({ fileName, reason }) =>
        `- \`${fileName}\`: ${GOOGLE_CHAT_REFUSED_FILE_REASON_TEXTS[reason]}`,
    ),
  ].join('\n');
