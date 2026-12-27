export class AircallWebhookRegistrationError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'AircallWebhookRegistrationError';
  }
}
