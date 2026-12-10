import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

const NOT_FOUND_STATUS = 404;

export const isAlloNotFoundError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.status === NOT_FOUND_STATUS;
