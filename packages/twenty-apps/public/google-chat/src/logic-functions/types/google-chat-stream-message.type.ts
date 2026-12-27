export type GoogleChatStreamMessage = {
  name: string;
  // Google Chat refuses a write that does not carry the token its last answer gave
  chunkToken: string;
};
