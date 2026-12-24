export class AircallCallSyncError extends Error {
  constructor({ message }: { message: string }) {
    super(message);
    this.name = 'AircallCallSyncError';
  }
}
