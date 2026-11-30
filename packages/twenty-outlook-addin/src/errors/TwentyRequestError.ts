export class TwentyRequestError extends Error {
  readonly status: number;
  readonly oauthError: string | undefined;

  constructor({
    message,
    status,
    oauthError,
  }: {
    message: string;
    status: number;
    oauthError?: string;
  }) {
    super(message);
    this.name = 'TwentyRequestError';
    this.status = status;
    this.oauthError = oauthError;
  }
}
