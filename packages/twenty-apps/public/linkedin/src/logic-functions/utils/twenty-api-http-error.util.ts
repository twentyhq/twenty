export class TwentyApiHttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'TwentyApiHttpError';
    this.status = status;
  }
}
