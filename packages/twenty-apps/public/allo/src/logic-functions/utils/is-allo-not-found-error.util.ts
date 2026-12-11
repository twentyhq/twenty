import { AlloApiError } from 'src/logic-functions/types/allo-api-error';

export const isAlloNotFoundError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.status === 404;
