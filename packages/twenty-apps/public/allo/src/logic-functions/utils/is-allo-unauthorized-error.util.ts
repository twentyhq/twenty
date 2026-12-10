import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

const UNAUTHORIZED_STATUS = 401;

export const isAlloUnauthorizedError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.status === UNAUTHORIZED_STATUS;
