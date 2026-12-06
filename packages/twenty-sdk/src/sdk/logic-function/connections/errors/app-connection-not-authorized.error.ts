export class AppConnectionNotAuthorizedError extends Error {
  readonly connectionId: string;

  constructor(connectionId: string) {
    super(`Connection ${connectionId} is not available to this run.`);
    this.name = 'AppConnectionNotAuthorizedError';
    this.connectionId = connectionId;
  }
}
