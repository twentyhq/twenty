import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';
import { isTransientAlloError } from 'src/logic-functions/utils/is-transient-allo-error.util';

export const isPermanentAlloError = (error: unknown): boolean =>
  (error instanceof AlloInvalidResponseError ||
    error instanceof AlloApiError) &&
  !isTransientAlloError(error);
