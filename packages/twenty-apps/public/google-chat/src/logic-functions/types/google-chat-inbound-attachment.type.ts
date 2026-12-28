export type GoogleChatInboundAttachment = {
  fileName: string;
  contentType: string | undefined;
  isDriveFile: boolean;
  // Set only for files uploaded to Chat, the only ones the media API serves
  mediaResourceName: string | undefined;
};
