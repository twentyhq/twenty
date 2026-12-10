export class AlloWebhookRegistrationError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'AlloWebhookRegistrationError';
  }
}
