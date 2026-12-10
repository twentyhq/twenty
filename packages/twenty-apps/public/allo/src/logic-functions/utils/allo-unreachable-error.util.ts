import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export class AlloUnreachableError extends Error {
  constructor({
    method,
    path,
    error,
  }: {
    method: string;
    path: string;
    error: unknown;
  }) {
    super(
      `Allo ${method} ${path} could not be reached: ${toErrorMessage(error)}`,
    );
    this.name = 'AlloUnreachableError';
  }
}
