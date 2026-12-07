import { Raw } from 'typeorm';

export const buildToolCallStatusCondition = (status: string) =>
  Raw((alias) => `${alias}->'result'->>'status' = :toolCallStatus`, {
    toolCallStatus: status,
  });
