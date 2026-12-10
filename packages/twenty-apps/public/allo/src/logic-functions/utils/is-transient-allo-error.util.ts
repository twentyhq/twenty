import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';
import { AlloUnreachableError } from 'src/logic-functions/utils/allo-unreachable-error.util';

const TOO_MANY_REQUESTS_STATUS = 429;
const SERVER_ERROR_STATUS_LOWER_BOUND = 500;

export const isTransientAlloError = (error: unknown): boolean =>
  error instanceof AlloUnreachableError ||
  (error instanceof AlloApiError &&
    (error.status === TOO_MANY_REQUESTS_STATUS ||
      error.status >= SERVER_ERROR_STATUS_LOWER_BOUND));
