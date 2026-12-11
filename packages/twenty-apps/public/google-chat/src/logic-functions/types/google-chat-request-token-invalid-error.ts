export class GoogleChatRequestTokenInvalidError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GoogleChatRequestTokenInvalidError';
  }
}
