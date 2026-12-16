import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';

export const isTransientAlloError = (error: unknown): boolean =>
  error instanceof AlloUnreachableError ||
  (error instanceof AlloApiError &&
    (error.status === 429 || error.status >= 500));
