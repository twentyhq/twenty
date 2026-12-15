export class GoogleChatApiError extends Error {
  readonly operation: string;
  readonly errorCode: number | undefined;

  constructor({
    operation,
    errorCode,
    description,
  }: {
    operation: string;
    errorCode?: number;
    description: string;
  }) {
    super(`Google Chat ${operation} failed: ${description}`);
    this.name = 'GoogleChatApiError';
    this.operation = operation;
    this.errorCode = errorCode;
  }
}
