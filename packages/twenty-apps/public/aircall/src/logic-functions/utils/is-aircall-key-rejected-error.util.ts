import { AircallApiError } from 'src/logic-functions/types/aircall-api-error';

export const isAircallKeyRejectedError = (error: unknown): boolean =>
  error instanceof AircallApiError &&
  (error.status === 401 || error.status === 403);
