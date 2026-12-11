export class AlloConnectionRefusedError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'AlloConnectionRefusedError';
  }
}
