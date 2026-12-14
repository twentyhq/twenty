export class GoogleChatRequestTokenInvalidError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'GoogleChatRequestTokenInvalidError';
  }
}
