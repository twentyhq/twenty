import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isPermanentAlloError } from 'src/logic-functions/utils/is-permanent-allo-error.util';

export const isAlloRecordRefusedError = (error: unknown): boolean =>
  isPermanentAlloError(error) && !isAlloKeyRejectedError(error);
