export class GraphqlRequestError extends Error {
  readonly code: string | undefined;

  constructor({ message, code }: { message: string; code?: string }) {
    super(message);
    this.name = 'GraphqlRequestError';
    this.code = code;
  }
}
