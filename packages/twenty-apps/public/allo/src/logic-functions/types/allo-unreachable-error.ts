import { type AlloRequestLabel } from 'src/logic-functions/types/allo-request-label.type';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export class AlloUnreachableError extends Error {
  constructor({ method, path, error }: AlloRequestLabel & { error: unknown }) {
    super(
      `Allo ${method} ${path} could not be reached: ${toErrorMessage(error)}`,
    );
    this.name = 'AlloUnreachableError';
  }
}
