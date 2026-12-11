import { type AlloRequestLabel } from 'src/logic-functions/types/allo-request-label.type';

export class AlloInvalidResponseError extends Error {
  constructor({ method, path }: AlloRequestLabel) {
    super(`Allo ${method} ${path} returned an unexpected response`);
    this.name = 'AlloInvalidResponseError';
  }
}
