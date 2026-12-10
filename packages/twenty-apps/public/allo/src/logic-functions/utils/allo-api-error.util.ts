import { isDefined } from 'twenty-sdk/utils';

import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloRequestLabel = { method: string; path: string };

export class AlloApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor({
    method,
    path,
    status,
    code,
  }: AlloRequestLabel & { status: number; code: string | null }) {
    super(
      `Allo ${method} ${path} answered HTTP ${status}${isDefined(code) ? ` (${code})` : ''}`,
    );
    this.name = 'AlloApiError';
    this.status = status;
    this.code = code;
  }
}

export class AlloUnreachableError extends Error {
  constructor({ method, path, error }: AlloRequestLabel & { error: unknown }) {
    super(
      `Allo ${method} ${path} could not be reached: ${toErrorMessage(error)}`,
    );
    this.name = 'AlloUnreachableError';
  }
}

export const isAlloUnauthorizedError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.status === 401;

export const isAlloNotFoundError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.status === 404;

export const isTransientAlloError = (error: unknown): boolean =>
  error instanceof AlloUnreachableError ||
  (error instanceof AlloApiError &&
    (error.status === 429 || error.status >= 500));
