import { AlloApiError } from 'src/logic-functions/types/allo-api-error';

export const isAlloUnauthorizedError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.status === 401;
