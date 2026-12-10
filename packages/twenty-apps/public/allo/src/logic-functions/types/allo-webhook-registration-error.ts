export class AlloWebhookRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AlloWebhookRegistrationError';
  }
}
