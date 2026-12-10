import { isDefined } from 'twenty-sdk/utils';

export class AlloApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor({
    method,
    path,
    status,
    code,
  }: {
    method: string;
    path: string;
    status: number;
    code: string | null;
  }) {
    super(
      `Allo ${method} ${path} answered HTTP ${status}${isDefined(code) ? ` (${code})` : ''}`,
    );
    this.name = 'AlloApiError';
    this.status = status;
    this.code = code;
  }
}
