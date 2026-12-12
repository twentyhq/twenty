import { AlloApiError } from 'src/logic-functions/types/allo-api-error';

export const isAlloKeyRejectedError = (error: unknown): boolean =>
  error instanceof AlloApiError &&
  (error.status === 401 || error.status === 403);
