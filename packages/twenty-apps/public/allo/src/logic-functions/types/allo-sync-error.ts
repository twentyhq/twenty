export class AlloSyncError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'AlloSyncError';
  }
}
