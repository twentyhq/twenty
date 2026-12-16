import { MAX, NIL, validate as uuidValidate } from 'uuid';

export const isValidUuid = (value: string): boolean =>
  uuidValidate(value) && value !== NIL && value.toLowerCase() !== MAX;
