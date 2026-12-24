export class AircallApiError extends Error {
  readonly status: number | null;

  constructor({
    request,
    reason,
    status = null,
  }: {
    request: string;
    reason: string;
    status?: number | null;
  }) {
    super(`Aircall ${request} ${reason}`);
    this.name = 'AircallApiError';
    this.status = status;
  }
}
