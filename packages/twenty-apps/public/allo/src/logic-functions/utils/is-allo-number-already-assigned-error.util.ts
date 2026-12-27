import { AlloApiError } from 'src/logic-functions/types/allo-api-error';

export const isAlloNumberAlreadyAssignedError = (error: unknown): boolean =>
  error instanceof AlloApiError && error.code === 'NUMBER_ALREADY_ASSIGNED';
