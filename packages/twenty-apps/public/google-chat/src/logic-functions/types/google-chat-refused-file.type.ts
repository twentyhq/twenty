export type GoogleChatRefusedFile = {
  fileName: string;
  reason:
    | 'DRIVE_FILE'
    | 'UNSUPPORTED_TYPE'
    | 'TOO_LARGE'
    | 'TOO_MANY'
    | 'UNREADABLE';
};
