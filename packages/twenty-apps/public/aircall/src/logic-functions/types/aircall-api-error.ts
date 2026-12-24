export class AircallApiError extends Error {
  readonly status: number | null;

  constructor({
    path,
    reason,
    status = null,
  }: {
    path: string;
    reason: string;
    status?: number | null;
  }) {
    super(`Aircall GET ${path} ${reason}`);
    this.name = 'AircallApiError';
    this.status = status;
  }
}
