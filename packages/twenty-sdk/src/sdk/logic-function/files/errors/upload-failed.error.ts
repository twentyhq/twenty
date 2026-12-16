export class UploadFailedError extends Error {
  readonly statusCode: number;

  constructor({ statusCode }: { statusCode: number }) {
    super(`Uploading the file answered HTTP ${statusCode}`);
    this.name = 'UploadFailedError';
    this.statusCode = statusCode;
  }
}
