export type GoogleChatAttachmentDownload =
  | { success: true; bytes: Uint8Array<ArrayBuffer> }
  | { success: false; reason: 'TOO_LARGE' | 'DOWNLOAD_FAILED' };
