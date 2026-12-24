export class AircallConnectionRefusedError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'AircallConnectionRefusedError';
  }
}
